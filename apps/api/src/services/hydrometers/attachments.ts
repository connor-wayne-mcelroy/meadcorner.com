import { and, asc, count, eq, gte, isNull, lt, max, min, sql, type SQL } from 'drizzle-orm';
import { db } from '../../drizzleClient.js';
import { hydrometerAttachments, hydrometerReadings, hydrometers, meadBatches, users } from '../../db/schema.js';
import {
  clockTimestamp,
  findOpenAttachment,
  HydrometerError,
  lockOwnedHydrometer,
  MAX_HYDROMETERS_PER_USER,
  roundTo,
  UNATTACHED_RETENTION_DAYS,
  type Executor,
} from './common.js';

const MAX_CALIBRATION_OFFSET = 0.02;
const CALIBRATION_WINDOW_SECONDS = 2 * 60 * 60;

export type BackfillPreview = {
  readingCount: number;
  firstRecordedAt: Date | null;
  lastRecordedAt: Date | null;
};

// Validation and selection shared by attach-preview and attach, so the
// preview can never promise readings that attach would refuse.
async function checkBackfill(
  executor: Executor,
  hydrometerId: number,
  backfillFrom: Date,
  now: SQL,
  hasOpenAttachment: boolean,
): Promise<void> {
  const from = sql`${backfillFrom.toISOString()}::timestamptz`;
  const result = await executor.execute<{ in_future: boolean; too_old: boolean; overlaps: boolean; previous_end: string | null }>(sql`
    SELECT
      ${from} >= ${now} AS in_future,
      ${from} < ${now} - make_interval(days => ${UNATTACHED_RETENTION_DAYS}) AS too_old,
      prev.previous_end::text AS previous_end,
      ${from} < coalesce(prev.previous_end, '-infinity'::timestamptz) AS overlaps
    FROM (
      SELECT CASE WHEN ${hasOpenAttachment} THEN ${now} ELSE max(${hydrometerAttachments.endedAt}) END AS previous_end
      FROM ${hydrometerAttachments}
      WHERE ${hydrometerAttachments.hydrometerId} = ${hydrometerId}
    ) prev
  `);
  const row = result.rows[0];
  if (!row) throw new Error('Backfill check returned nothing');
  if (row.in_future) {
    throw new HydrometerError(422, 'The backfill start must be in the past');
  }
  if (row.too_old) {
    throw new HydrometerError(422, `Unattached readings are only kept for ${UNATTACHED_RETENTION_DAYS} days`);
  }
  if (row.overlaps) {
    throw new HydrometerError(422, hasOpenAttachment
      ? 'This hydrometer is attached to a batch; earlier readings belong to that batch'
      : `Readings before ${new Date(row.previous_end!).toISOString()} belong to an earlier attachment`);
  }
}

function backfillPredicate(hydrometerId: number, startedAt: SQL, now: SQL): SQL {
  return and(
    eq(hydrometerReadings.hydrometerId, hydrometerId),
    isNull(hydrometerReadings.attachmentId),
    gte(hydrometerReadings.recordedAt, startedAt),
    lt(hydrometerReadings.recordedAt, now),
  )!;
}

export async function previewBackfill(userId: string, hydrometerId: number, backfillFrom: Date): Promise<BackfillPreview> {
  const [device] = await db.select({ id: hydrometers.id })
    .from(hydrometers)
    .where(and(eq(hydrometers.id, hydrometerId), eq(hydrometers.userId, userId)));
  if (!device) throw new HydrometerError(404, 'Hydrometer not found');

  const now = await clockTimestamp(db);
  const open = await findOpenAttachment(db, hydrometerId);
  await checkBackfill(db, hydrometerId, backfillFrom, now, open !== null);

  const startedAt = sql`${backfillFrom.toISOString()}::timestamptz`;
  const [summary] = await db.select({
    readingCount: count(),
    firstRecordedAt: min(hydrometerReadings.recordedAt),
    lastRecordedAt: max(hydrometerReadings.recordedAt),
  })
    .from(hydrometerReadings)
    .where(backfillPredicate(hydrometerId, startedAt, now));
  return summary;
}

export async function attachHydrometer(params: {
  userId: string;
  hydrometerId: number;
  batchId: number;
  backfillFrom?: Date;
}) {
  const { userId, hydrometerId, batchId, backfillFrom } = params;

  return db.transaction(async (tx) => {
    const device = await lockOwnedHydrometer(tx, userId, hydrometerId);
    if (device.archivedAt) {
      throw new HydrometerError(409, 'Restore this hydrometer before attaching it');
    }

    // FOR KEY SHARE on the target batch, taken before touching any
    // attachment: a concurrent batch delete either finishes first (we wait,
    // the row is skipped, 404) or waits for this attach to commit and then
    // cascades. Without it the insert's foreign-key check could fail after
    // the delete commits and surface as a 500.
    const [batch] = await tx.select({ id: meadBatches.id })
      .from(meadBatches)
      .where(and(eq(meadBatches.id, batchId), eq(meadBatches.userId, userId)))
      .for('key share');
    if (!batch) throw new HydrometerError(404, 'Batch not found');

    const now = await clockTimestamp(tx);
    const open = await findOpenAttachment(tx, hydrometerId);

    // Re-attaching to the batch it already feeds is a no-op.
    if (open && open.batchId === batchId && !backfillFrom) {
      return { attachment: open, claimedReadings: 0, endedAttachmentId: null };
    }

    if (backfillFrom) {
      await checkBackfill(tx, hydrometerId, backfillFrom, now, open !== null);
    }

    if (open) {
      await tx.update(hydrometerAttachments)
        .set({ endedAt: now })
        .where(eq(hydrometerAttachments.id, open.id));
    }

    const startedAt = backfillFrom ? sql`${backfillFrom.toISOString()}::timestamptz` : now;
    const [attachment] = await tx.insert(hydrometerAttachments)
      // created_at is the claim cutoff below, so the readings a backfill
      // brought in are exactly those recorded before it.
      .values({ hydrometerId, batchId, startedAt, createdAt: now, isBackfill: backfillFrom !== undefined })
      .returning();

    let claimedReadings = 0;
    if (backfillFrom) {
      const claimed = await tx.update(hydrometerReadings)
        .set({ attachmentId: attachment.id })
        .where(backfillPredicate(hydrometerId, startedAt, now))
        .returning({ id: hydrometerReadings.id });
      claimedReadings = claimed.length;
    }

    return { attachment, claimedReadings, endedAttachmentId: open?.id ?? null };
  });
}

// `expectedAttachmentId` guards against acting on a stale screen: if the
// hydrometer has since moved to another batch, ending "whatever is open"
// would detach the newer batch instead of the one the user was looking at.
export async function detachHydrometer(userId: string, hydrometerId: number, expectedAttachmentId?: number) {
  return db.transaction(async (tx) => {
    await lockOwnedHydrometer(tx, userId, hydrometerId);
    if (expectedAttachmentId !== undefined) {
      const open = await findOpenAttachment(tx, hydrometerId);
      if (open?.id !== expectedAttachmentId) {
        throw new HydrometerError(409, open
          ? 'This hydrometer has moved to another batch since this page loaded. Refresh to see where it is now.'
          : 'This hydrometer is no longer attached to this batch. Refresh to see its current state.');
      }
    }
    const now = await clockTimestamp(tx);
    const ended = await tx.update(hydrometerAttachments)
      .set({ endedAt: now })
      .where(and(eq(hydrometerAttachments.hydrometerId, hydrometerId), isNull(hydrometerAttachments.endedAt)))
      .returning();
    return { endedAttachment: ended[0] ?? null };
  });
}

export async function archiveHydrometer(userId: string, hydrometerId: number) {
  return db.transaction(async (tx) => {
    const device = await lockOwnedHydrometer(tx, userId, hydrometerId);
    if (device.archivedAt) return { archived: true, endedAttachment: null };

    const now = await clockTimestamp(tx);
    const ended = await tx.update(hydrometerAttachments)
      .set({ endedAt: now })
      .where(and(eq(hydrometerAttachments.hydrometerId, hydrometerId), isNull(hydrometerAttachments.endedAt)))
      .returning();
    await tx.update(hydrometers)
      .set({ archivedAt: now, updatedAt: sql`now()` })
      .where(eq(hydrometers.id, hydrometerId));
    return { archived: true, endedAttachment: ended[0] ?? null };
  });
}

export async function restoreHydrometer(userId: string, hydrometerId: number) {
  return db.transaction(async (tx) => {
    // Same lock order as device discovery (users row, then hydrometer) so the
    // active-device cap holds across restore and first reports.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update');
    const device = await lockOwnedHydrometer(tx, userId, hydrometerId);
    if (!device.archivedAt) return { restored: true };

    const [{ active }] = await tx.select({ active: count() })
      .from(hydrometers)
      .where(and(eq(hydrometers.userId, userId), isNull(hydrometers.archivedAt)));
    if (active >= MAX_HYDROMETERS_PER_USER) {
      throw new HydrometerError(409, `You can have ${MAX_HYDROMETERS_PER_USER} active hydrometers; archive one first`);
    }

    await tx.update(hydrometers)
      .set({ archivedAt: null, updatedAt: sql`now()` })
      .where(eq(hydrometers.id, hydrometerId));
    return { restored: true };
  });
}

export async function calibrateAttachment(params: {
  userId: string;
  attachmentId: number;
  referenceGravity: number;
  at: Date;
}) {
  const { userId, attachmentId, referenceGravity, at } = params;

  const [attachment] = await db.select({ id: hydrometerAttachments.id })
    .from(hydrometerAttachments)
    .innerJoin(hydrometers, eq(hydrometers.id, hydrometerAttachments.hydrometerId))
    .where(and(eq(hydrometerAttachments.id, attachmentId), eq(hydrometers.userId, userId)));
  if (!attachment) throw new HydrometerError(404, 'Attachment not found');

  const target = sql`${at.toISOString()}::timestamptz`;
  const distance = sql`abs(extract(epoch from (${hydrometerReadings.recordedAt} - ${target})))`;
  const [nearest] = await db.select({
    id: hydrometerReadings.id,
    recordedAt: hydrometerReadings.recordedAt,
    specificGravityRaw: hydrometerReadings.specificGravityRaw,
  })
    .from(hydrometerReadings)
    .where(and(
      eq(hydrometerReadings.attachmentId, attachmentId),
      sql`${distance} <= ${CALIBRATION_WINDOW_SECONDS}`,
    ))
    .orderBy(asc(distance))
    .limit(1);
  if (!nearest) {
    throw new HydrometerError(422, 'No reading from this hydrometer within 2 hours of that time');
  }

  const gravityOffset = roundTo(referenceGravity - nearest.specificGravityRaw, 4);
  if (Math.abs(gravityOffset) > MAX_CALIBRATION_OFFSET) {
    throw new HydrometerError(422,
      `That would be an offset of ${gravityOffset.toFixed(4)}; calibration is limited to ±${MAX_CALIBRATION_OFFSET.toFixed(3)}. Check the reference reading or the device.`);
  }

  const updated = await db.update(hydrometerAttachments)
    .set({ gravityOffset })
    .where(eq(hydrometerAttachments.id, attachmentId))
    .returning({ id: hydrometerAttachments.id });
  // The batch (and so this attachment) may have been deleted since the
  // ownership check above.
  if (updated.length === 0) throw new HydrometerError(404, 'Attachment not found');

  return { attachmentId, gravityOffset, reading: nearest };
}
