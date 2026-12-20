import { and, count, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { db } from '../../drizzleClient.js';
import { hydrometerAttachments, hydrometerIngestTokens, hydrometerReadings, hydrometers, users } from '../../db/schema.js';
import { identityBrands, parseHydrometerPayload, type HydrometerBrand, type ParsedReading } from '../../utils/hydrometerPayload.js';
import { hashIngestToken } from '../../utils/hydrometerTokens.js';
import { MAX_HYDROMETERS_PER_USER, type Executor, type Tx } from './common.js';

export type IngestOutcome =
  | { status: 'unknown_token' }
  // Misconfigured sender (no identifiable device) or device limit: 422.
  | { status: 'rejected'; reason: string }
  // Not a hydrometer reading (other RAPT events or device types): 200.
  | { status: 'ignored'; reason: string }
  // Identified device, unusable reading; recorded on the hydrometer: 200.
  | { status: 'discarded'; hydrometerId: number; reason: string }
  | { status: 'stored'; hydrometerId: number; readingId: number }
  | { status: 'duplicate'; hydrometerId: number }
  | { status: 'archived'; hydrometerId: number };

export type IngestInput = {
  brand: HydrometerBrand;
  token: string;
  // null when the body was empty or neither JSON nor form data
  body: Record<string, unknown> | null;
  rawPayload: unknown;
};

const DUPLICATE_WINDOW_SECONDS = 60;

export async function ingestReading(input: IngestInput): Promise<IngestOutcome> {
  const [tokenRow] = await db.select({ id: hydrometerIngestTokens.id, userId: hydrometerIngestTokens.userId })
    .from(hydrometerIngestTokens)
    .where(and(
      eq(hydrometerIngestTokens.tokenHash, hashIngestToken(input.token)),
      isNull(hydrometerIngestTokens.revokedAt),
    ))
    .limit(1);
  if (!tokenRow) return { status: 'unknown_token' };

  if (!input.body) {
    const reason = 'The request body was empty or was not JSON or form data';
    await recordTokenRejection(db, tokenRow.id, reason);
    return { status: 'rejected', reason };
  }

  const parsed = parseHydrometerPayload(input.brand, input.body);
  if (!parsed.ok) {
    if (parsed.kind === 'ignored') {
      return { status: 'ignored', reason: parsed.reason };
    }
    if (parsed.kind === 'invalid') {
      // No device to pin it on; setup shows token-level rejections.
      await recordTokenRejection(db, tokenRow.id, parsed.reason);
      return { status: 'rejected', reason: parsed.reason };
    }
    // Unusable reading from an identifiable device: discover the device so
    // setup can show it as connected, record why the reading was dropped, and
    // acknowledge with 200. RAPT counts non-2xx deliveries as stream errors,
    // and a Pill lying on the bench before brew day would otherwise rack them up.
    const unusable = parsed;
    return db.transaction(async (tx): Promise<IngestOutcome> => {
      const device = await lockOrDiscoverHydrometer(tx, tokenRow.userId, tokenRow.id, input.brand, unusable);
      if ('status' in device) return device;
      const reason = device.archivedAt ? 'Archived hydrometer; readings are not stored' : unusable.reason;
      await tx.update(hydrometers)
        .set({ lastRejectionAt: sql`now()`, lastRejectionReason: reason.slice(0, 200) })
        .where(eq(hydrometers.id, device.id));
      return device.archivedAt
        ? { status: 'archived', hydrometerId: device.id }
        : { status: 'discarded', hydrometerId: device.id, reason: unusable.reason };
    });
  }

  const reading = parsed.reading;
  return db.transaction(async (tx) => {
    const device = await lockOrDiscoverHydrometer(tx, tokenRow.userId, tokenRow.id, input.brand, reading);
    if ('status' in device) return device;

    if (device.archivedAt) {
      await tx.update(hydrometers)
        .set({ lastRejectionAt: sql`now()`, lastRejectionReason: 'Archived hydrometer; readings are not stored' })
        .where(eq(hydrometers.id, device.id));
      return { status: 'archived', hydrometerId: device.id };
    }

    // FOR KEY SHARE: deleting the batch cascades to this attachment, and that
    // delete doesn't take the hydrometer lock. Locking the row serializes the
    // two: if the delete is already in flight we wait, the row is skipped and
    // the reading is stored unattached; if we lock first, the delete waits and
    // then removes this reading along with the batch. Without it, the insert's
    // foreign-key check could fail after the cascade and lose the reading.
    const [openAttachment] = await tx.select({ id: hydrometerAttachments.id })
      .from(hydrometerAttachments)
      .where(and(eq(hydrometerAttachments.hydrometerId, device.id), isNull(hydrometerAttachments.endedAt)))
      .limit(1)
      .for('key share');
    const attachmentId = openAttachment?.id ?? null;

    // Duplicate check against the latest reading of the same hydrometer within
    // the same attachment, so moving a device starts a fresh comparison.
    const [previous] = await tx.select({
      specificGravityRaw: hydrometerReadings.specificGravityRaw,
      temperatureC: hydrometerReadings.temperatureC,
      isRecent: sql<boolean>`${hydrometerReadings.recordedAt} > clock_timestamp() - make_interval(secs => ${DUPLICATE_WINDOW_SECONDS})`,
    })
      .from(hydrometerReadings)
      .where(and(
        eq(hydrometerReadings.hydrometerId, device.id),
        attachmentId === null
          ? isNull(hydrometerReadings.attachmentId)
          : eq(hydrometerReadings.attachmentId, attachmentId),
      ))
      .orderBy(desc(hydrometerReadings.recordedAt), desc(hydrometerReadings.id))
      .limit(1);
    if (previous?.isRecent && sameValues(previous, reading)) {
      return { status: 'duplicate', hydrometerId: device.id };
    }

    const [inserted] = await tx.insert(hydrometerReadings)
      .values({
        hydrometerId: device.id,
        attachmentId,
        recordedAt: sql`clock_timestamp()`,
        specificGravityRaw: reading.specificGravity,
        temperatureC: reading.temperatureC,
        battery: reading.battery,
        rssi: reading.rssi,
        rawPayload: input.rawPayload,
      })
      .returning({ id: hydrometerReadings.id, recordedAt: hydrometerReadings.recordedAt });

    await tx.update(hydrometers)
      .set({
        lastReadingAt: inserted.recordedAt,
        // Keep the last known battery/signal when a payload omits them.
        ...(reading.battery !== null ? { lastBattery: reading.battery } : {}),
        ...(reading.rssi !== null ? { lastRssi: reading.rssi } : {}),
        updatedAt: sql`now()`,
      })
      .where(eq(hydrometers.id, device.id));

    return { status: 'stored', hydrometerId: device.id, readingId: inserted.id };
  });
}

type LockedOrOutcome = typeof hydrometers.$inferSelect | { status: 'rejected'; reason: string };

// Known device: lock its row. First report: there is no row to lock, so lock
// the account's users row to serialize discovery and the device cap, insert
// conflict-safely, then lock the new hydrometer row.
//
// Lookups span identityBrands(brand): on the custom path an existing iSpindel
// or custom-stream hydrometer with the same name is the same device, so a
// sender that switches between the two formats keeps one hydrometer (and the
// brand it was discovered with). The users-row lock covers both brands, so
// two first reports can't create one of each.
async function lockOrDiscoverHydrometer(
  tx: Tx,
  userId: string,
  tokenId: number,
  brand: HydrometerBrand,
  reading: Pick<ParsedReading, 'externalKey' | 'defaultName'>,
): Promise<LockedOrOutcome> {
  const existing = await lockByKey(tx, userId, brand, reading.externalKey);
  if (existing) return existing;

  await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update');

  const discoveredMeanwhile = await lockByKey(tx, userId, brand, reading.externalKey);
  if (discoveredMeanwhile) return discoveredMeanwhile;

  const [{ active }] = await tx.select({ active: count() })
    .from(hydrometers)
    .where(and(eq(hydrometers.userId, userId), isNull(hydrometers.archivedAt)));
  if (active >= MAX_HYDROMETERS_PER_USER) {
    const reason = `Device limit reached (${MAX_HYDROMETERS_PER_USER}); archive a hydrometer to add "${reading.defaultName}"`;
    await recordTokenRejection(tx, tokenId, reason.slice(0, 200));
    return { status: 'rejected', reason };
  }

  await tx.insert(hydrometers)
    .values({ userId, brand, externalKey: reading.externalKey, name: reading.defaultName })
    .onConflictDoNothing();

  const created = await lockByKey(tx, userId, brand, reading.externalKey);
  if (!created) throw new Error('Hydrometer missing after insert');
  return created;
}

async function lockByKey(tx: Tx, userId: string, brand: HydrometerBrand, externalKey: string) {
  const brands = identityBrands(brand);
  const [row] = await tx.select()
    .from(hydrometers)
    .where(and(
      eq(hydrometers.userId, userId),
      brands.length === 1 ? eq(hydrometers.brand, brand) : inArray(hydrometers.brand, brands),
      eq(hydrometers.externalKey, externalKey),
    ))
    .orderBy(hydrometers.id)
    .limit(1)
    .for('update');
  return row ?? null;
}

async function recordTokenRejection(executor: Executor, tokenId: number, reason: string) {
  await executor.update(hydrometerIngestTokens)
    .set({ lastRejectionAt: sql`now()`, lastRejectionReason: reason.slice(0, 200) })
    .where(eq(hydrometerIngestTokens.id, tokenId));
}

function sameValues(
  previous: { specificGravityRaw: number; temperatureC: number | null },
  reading: ParsedReading,
): boolean {
  const gravityMatches = Math.round(previous.specificGravityRaw * 10_000) === Math.round(reading.specificGravity * 10_000);
  const temperatureMatches = previous.temperatureC === null || reading.temperatureC === null
    ? previous.temperatureC === reading.temperatureC
    : Math.round(previous.temperatureC * 10) === Math.round(reading.temperatureC * 10);
  return gravityMatches && temperatureMatches;
}
