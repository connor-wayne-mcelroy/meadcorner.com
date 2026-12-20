import { and, asc, count, desc, eq, gte, isNull, max, min, sql } from 'drizzle-orm';
import { db } from '../../drizzleClient.js';
import { hydrometerAttachments, hydrometerReadings, hydrometers, meadBatches } from '../../db/schema.js';
import { hydrometerStatus, roundTo, UNATTACHED_RETENTION_DAYS } from './common.js';

export const DEFAULT_MAX_POINTS = 200;
export const MAX_POINTS_CEILING = 500;
const MIN_BUCKET_SECONDS = 60;

function hydrometerSelection() {
  return {
    id: hydrometers.id,
    brand: hydrometers.brand,
    name: hydrometers.name,
    externalKey: hydrometers.externalKey,
    lastReadingAt: hydrometers.lastReadingAt,
    lastBattery: hydrometers.lastBattery,
    lastRssi: hydrometers.lastRssi,
    lastRejectionAt: hydrometers.lastRejectionAt,
    lastRejectionReason: hydrometers.lastRejectionReason,
    archivedAt: hydrometers.archivedAt,
    createdAt: hydrometers.createdAt,
    attachmentId: hydrometerAttachments.id,
    attachmentBatchId: hydrometerAttachments.batchId,
    attachmentBatchName: meadBatches.name,
    attachmentStartedAt: hydrometerAttachments.startedAt,
    attachmentGravityOffset: hydrometerAttachments.gravityOffset,
  };
}

function hydrometerQuery() {
  return db.select(hydrometerSelection())
    .from(hydrometers)
    .leftJoin(hydrometerAttachments, and(
      eq(hydrometerAttachments.hydrometerId, hydrometers.id),
      isNull(hydrometerAttachments.endedAt),
    ))
    .leftJoin(meadBatches, eq(meadBatches.id, hydrometerAttachments.batchId));
}

type HydrometerRow = Awaited<ReturnType<typeof hydrometerQuery>>[number];

function toHydrometerSummary(row: HydrometerRow) {
  return {
    id: row.id,
    brand: row.brand,
    name: row.name,
    externalKey: row.externalKey,
    status: hydrometerStatus(row.lastReadingAt, row.lastRejectionAt),
    lastReadingAt: row.lastReadingAt,
    lastBattery: row.lastBattery,
    lastRssi: row.lastRssi,
    lastRejectionAt: row.lastRejectionAt,
    lastRejectionReason: row.lastRejectionReason,
    archivedAt: row.archivedAt,
    createdAt: row.createdAt,
    currentAttachment: row.attachmentId === null ? null : {
      id: row.attachmentId,
      batchId: row.attachmentBatchId!,
      batchName: row.attachmentBatchName!,
      startedAt: row.attachmentStartedAt!,
      gravityOffset: row.attachmentGravityOffset!,
    },
  };
}

export async function listHydrometers(userId: string) {
  const rows = await hydrometerQuery()
    .where(eq(hydrometers.userId, userId))
    .orderBy(sql`${hydrometers.archivedAt} IS NOT NULL`, asc(hydrometers.createdAt), asc(hydrometers.id));
  return rows.map(toHydrometerSummary);
}

export async function getHydrometerDetail(userId: string, hydrometerId: number) {
  const [row] = await hydrometerQuery()
    .where(and(eq(hydrometers.id, hydrometerId), eq(hydrometers.userId, userId)));
  if (!row) return null;

  // Only readings inside the retention window can be backfilled, so only
  // those are offered.
  const [unattached] = await db.select({
    readingCount: count(),
    firstRecordedAt: min(hydrometerReadings.recordedAt),
    lastRecordedAt: max(hydrometerReadings.recordedAt),
  })
    .from(hydrometerReadings)
    .where(and(
      eq(hydrometerReadings.hydrometerId, hydrometerId),
      isNull(hydrometerReadings.attachmentId),
      sql`${hydrometerReadings.recordedAt} >= now() - make_interval(days => ${UNATTACHED_RETENTION_DAYS})`,
    ));

  return { ...toHydrometerSummary(row), unattachedReadings: unattached };
}

export async function renameHydrometer(userId: string, hydrometerId: number, name: string) {
  const [row] = await db.update(hydrometers)
    .set({ name, updatedAt: sql`now()` })
    .where(and(eq(hydrometers.id, hydrometerId), eq(hydrometers.userId, userId)))
    .returning({ id: hydrometers.id });
  return row ? getHydrometerDetail(userId, hydrometerId) : null;
}

// One fixed-width time bucket. Buckets with no readings are included with
// null values so charts show outages as gaps instead of joining across them.
export type SeriesPoint = {
  bucketStart: Date;
  specificGravity: number | null;
  temperatureC: number | null;
  readingCount: number;
};

// Device data for a batch's Insights: one downsampled series per attachment
// (never averaged across attachments or devices, since offsets differ), the
// latest raw reading, and the change over the last 24 hours from raw rows.
export async function getBatchHydrometerReadings(userId: string, batchId: number, maxPoints: number) {
  const [batch] = await db.select({ id: meadBatches.id })
    .from(meadBatches)
    .where(and(eq(meadBatches.id, batchId), eq(meadBatches.userId, userId)));
  if (!batch) return null;

  const attachments = await db.select({
    id: hydrometerAttachments.id,
    startedAt: hydrometerAttachments.startedAt,
    endedAt: hydrometerAttachments.endedAt,
    startedEpoch: sql<number>`extract(epoch from ${hydrometerAttachments.startedAt})::float8`,
    endedEpoch: sql<number | null>`extract(epoch from ${hydrometerAttachments.endedAt})::float8`,
    gravityOffset: hydrometerAttachments.gravityOffset,
    isBackfill: hydrometerAttachments.isBackfill,
    hydrometerId: hydrometers.id,
    hydrometerName: hydrometers.name,
    hydrometerBrand: hydrometers.brand,
    hydrometerLastReadingAt: hydrometers.lastReadingAt,
    hydrometerLastBattery: hydrometers.lastBattery,
    hydrometerLastRejectionAt: hydrometers.lastRejectionAt,
    hydrometerLastRejectionReason: hydrometers.lastRejectionReason,
  })
    .from(hydrometerAttachments)
    .innerJoin(hydrometers, eq(hydrometers.id, hydrometerAttachments.hydrometerId))
    .where(eq(hydrometerAttachments.batchId, batchId))
    .orderBy(asc(hydrometerAttachments.startedAt), asc(hydrometerAttachments.id));

  if (attachments.length === 0) {
    return { bucketSeconds: null, attachments: [] };
  }

  // One bucket grid for the whole batch (epoch seconds from the earliest
  // attachment start) so every attachment's series lines up in time.
  const [span] = await db.select({
    originEpoch: sql<number>`extract(epoch from min(${hydrometerAttachments.startedAt}))::float8`,
    nowEpoch: sql<number>`extract(epoch from now())::float8`,
    endEpoch: sql<number>`extract(epoch from max(coalesce(${hydrometerAttachments.endedAt}, now())))::float8`,
  })
    .from(hydrometerAttachments)
    .where(eq(hydrometerAttachments.batchId, batchId));
  const bucketSeconds = Math.max(MIN_BUCKET_SECONDS, Math.ceil((span.endEpoch - span.originEpoch) / maxPoints));
  const bucketIndexOf = (epoch: number) => Math.floor((epoch - span.originEpoch) / bucketSeconds);

  const result = [];
  for (const attachment of attachments) {
    const offset = attachment.gravityOffset;

    const buckets = await db.select({
      bucket: sql<number>`floor((extract(epoch from ${hydrometerReadings.recordedAt})::float8 - ${span.originEpoch}::float8) / ${bucketSeconds}::float8)::int`,
      specificGravityRaw: sql<string>`avg(${hydrometerReadings.specificGravityRaw})`,
      temperatureC: sql<string | null>`avg(${hydrometerReadings.temperatureC})`,
      readingCount: sql<number>`count(*)::int`,
    })
      .from(hydrometerReadings)
      .where(eq(hydrometerReadings.attachmentId, attachment.id))
      // Positional: repeating the bucket expression would bind fresh
      // parameters, and Postgres wouldn't recognise it as the same expression.
      .groupBy(sql`1`)
      .orderBy(sql`1`);
    const byIndex = new Map(buckets.map((b) => [b.bucket, b]));

    // Every bucket the attachment spans, populated or not.
    const endEpoch = attachment.endedEpoch ?? span.nowEpoch;
    const indices = buckets.map((b) => b.bucket);
    const firstIndex = Math.min(bucketIndexOf(attachment.startedEpoch), ...indices);
    const lastIndex = Math.max(bucketIndexOf(endEpoch), ...indices);

    const series: SeriesPoint[] = [];
    for (let index = firstIndex; index <= lastIndex; index++) {
      const b = byIndex.get(index);
      series.push({
        bucketStart: new Date((span.originEpoch + index * bucketSeconds) * 1000),
        specificGravity: b ? roundTo(Number(b.specificGravityRaw) + offset, 4) : null,
        temperatureC: b && b.temperatureC !== null ? roundTo(Number(b.temperatureC), 2) : null,
        readingCount: b ? b.readingCount : 0,
      });
    }

    const [latest] = await db.select({
      id: hydrometerReadings.id,
      recordedAt: hydrometerReadings.recordedAt,
      specificGravityRaw: hydrometerReadings.specificGravityRaw,
      temperatureC: hydrometerReadings.temperatureC,
    })
      .from(hydrometerReadings)
      .where(eq(hydrometerReadings.attachmentId, attachment.id))
      .orderBy(desc(hydrometerReadings.recordedAt), desc(hydrometerReadings.id))
      .limit(1);

    let change24h: { specificGravity: number; since: Date } | null = null;
    if (latest) {
      const [baseline] = await db.select({
        recordedAt: hydrometerReadings.recordedAt,
        specificGravityRaw: hydrometerReadings.specificGravityRaw,
      })
        .from(hydrometerReadings)
        .where(and(
          eq(hydrometerReadings.attachmentId, attachment.id),
          gte(hydrometerReadings.recordedAt, sql`${latest.recordedAt.toISOString()}::timestamptz - interval '24 hours'`),
        ))
        .orderBy(asc(hydrometerReadings.recordedAt), asc(hydrometerReadings.id))
        .limit(1);
      if (baseline && baseline.recordedAt.getTime() < latest.recordedAt.getTime()) {
        // The offset cancels out of a difference, so raw values are used.
        change24h = {
          specificGravity: roundTo(latest.specificGravityRaw - baseline.specificGravityRaw, 4),
          since: baseline.recordedAt,
        };
      }
    }

    result.push({
      id: attachment.id,
      startedAt: attachment.startedAt,
      endedAt: attachment.endedAt,
      gravityOffset: offset,
      isBackfill: attachment.isBackfill,
      hydrometer: {
        id: attachment.hydrometerId,
        name: attachment.hydrometerName,
        brand: attachment.hydrometerBrand,
        status: hydrometerStatus(attachment.hydrometerLastReadingAt, attachment.hydrometerLastRejectionAt),
        lastReadingAt: attachment.hydrometerLastReadingAt,
        lastBattery: attachment.hydrometerLastBattery,
        lastRejectionAt: attachment.hydrometerLastRejectionAt,
        lastRejectionReason: attachment.hydrometerLastRejectionReason,
      },
      latest: latest ? {
        readingId: latest.id,
        recordedAt: latest.recordedAt,
        specificGravity: roundTo(latest.specificGravityRaw + offset, 4),
        specificGravityRaw: latest.specificGravityRaw,
        temperatureC: latest.temperatureC,
      } : null,
      change24h,
      series,
    });
  }

  return { bucketSeconds, attachments: result };
}

// The batch's attachments as Journal entries need them: when each started,
// ended and was made, and what a backfill brought in. No readings or series,
// so the Journal never pays for the chart's aggregation.
//
// Empty intervals (an attach immediately undone) are left out here, in SQL,
// because their microsecond timestamps don't survive the trip to JSON.
//
// backfilledReadingCount / backfilledFrom: the readings recorded before the
// attachment was made, and the first of them (attach sets created_at to its
// claim cutoff, so these are exactly what it claimed). Zero and null when the
// chosen window held none. Null for a plain attach.
// Known limit: backfills made before 2026-12-14 have created_at at their
// transaction start, a few milliseconds before the cutoff. A reading stored
// while such an attach waited for the device lock is claimed but not counted.
// Nothing stored tells those rows apart, and the only effect is that the
// Journal says "<name> attached" instead of "Added <name> readings", which is
// still true. Accepted rather than adding a column.
export async function getBatchHydrometerJournal(userId: string, batchId: number) {
  const [batch] = await db.select({ id: meadBatches.id })
    .from(meadBatches)
    .where(and(eq(meadBatches.id, batchId), eq(meadBatches.userId, userId)));
  if (!batch) return null;

  const attachments = await db.select({
    id: hydrometerAttachments.id,
    startedAt: hydrometerAttachments.startedAt,
    endedAt: hydrometerAttachments.endedAt,
    createdAt: hydrometerAttachments.createdAt,
    isBackfill: hydrometerAttachments.isBackfill,
    backfilledReadingCount: sql<number | null>`CASE WHEN ${hydrometerAttachments.isBackfill} THEN (
      SELECT count(*)::int FROM hydrometer_readings r
      WHERE r.attachment_id = ${hydrometerAttachments.id} AND r.recorded_at < ${hydrometerAttachments.createdAt}
    ) END`,
    backfilledFrom: sql<Date | null>`CASE WHEN ${hydrometerAttachments.isBackfill} THEN (
      SELECT min(r.recorded_at) FROM hydrometer_readings r
      WHERE r.attachment_id = ${hydrometerAttachments.id} AND r.recorded_at < ${hydrometerAttachments.createdAt}
    ) END`.mapWith((value: string | null): Date | null => (value === null ? null : new Date(value))),
    // The device's current name, archived or not.
    hydrometer: {
      id: hydrometers.id,
      name: hydrometers.name,
    },
  })
    .from(hydrometerAttachments)
    .innerJoin(hydrometers, eq(hydrometers.id, hydrometerAttachments.hydrometerId))
    .where(and(
      eq(hydrometerAttachments.batchId, batchId),
      // Both the batch and the device must be the caller's.
      eq(hydrometers.userId, userId),
      sql`(${hydrometerAttachments.endedAt} IS NULL OR ${hydrometerAttachments.endedAt} > ${hydrometerAttachments.startedAt})`,
    ))
    .orderBy(asc(hydrometerAttachments.startedAt), asc(hydrometerAttachments.id));

  return { attachments };
}
