import { and, eq, isNull, sql, type SQL } from 'drizzle-orm';
import { db } from '../../drizzleClient.js';
import { hydrometerAttachments, hydrometers } from '../../db/schema.js';

export type Db = typeof db;
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
export type Executor = Db | Tx;

export const MAX_HYDROMETERS_PER_USER = 20;
export const UNATTACHED_RETENTION_DAYS = 30;
export const OFFLINE_AFTER_HOURS = 12;

// Thrown by services for expected failures; routes turn it into a JSON error.
export class HydrometerError extends Error {
  constructor(public readonly status: 400 | 404 | 409 | 422, message: string) {
    super(message);
    this.name = 'HydrometerError';
  }
}

// Server time as text, read after the caller has taken its locks. Kept as text
// and fed back with ::timestamptz so microseconds survive — a JS Date would
// truncate to milliseconds and could place a reading just outside the
// attachment interval it was assigned to.
export async function clockTimestamp(executor: Executor): Promise<SQL> {
  const result = await executor.execute<{ now: string }>(sql`SELECT clock_timestamp()::text AS now`);
  const now = result.rows[0]?.now;
  if (!now) throw new Error('clock_timestamp() returned nothing');
  return sql`${now}::timestamptz`;
}

export type LockedHydrometer = typeof hydrometers.$inferSelect;

export async function lockOwnedHydrometer(tx: Tx, userId: string, hydrometerId: number): Promise<LockedHydrometer> {
  const [row] = await tx.select()
    .from(hydrometers)
    .where(and(eq(hydrometers.id, hydrometerId), eq(hydrometers.userId, userId)))
    .for('update');
  if (!row) throw new HydrometerError(404, 'Hydrometer not found');
  return row;
}

export async function findOpenAttachment(executor: Executor, hydrometerId: number) {
  const [row] = await executor.select()
    .from(hydrometerAttachments)
    .where(and(eq(hydrometerAttachments.hydrometerId, hydrometerId), isNull(hydrometerAttachments.endedAt)))
    .limit(1);
  return row ?? null;
}

export type HydrometerStatus = 'waiting' | 'reporting' | 'offline';

// Offline means the device has gone quiet, so a rejected reading counts as
// contact: a Pill lying on the floor still reports, and calling it offline
// sends the user hunting for a connection problem that isn't there.
export function hydrometerStatus(
  lastReadingAt: Date | null,
  lastRejectionAt: Date | null = null,
  now: Date = new Date(),
): HydrometerStatus {
  if (!lastReadingAt) return 'waiting';
  const lastContact = lastRejectionAt && lastRejectionAt > lastReadingAt ? lastRejectionAt : lastReadingAt;
  const ageHours = (now.getTime() - lastContact.getTime()) / 3_600_000;
  return ageHours > OFFLINE_AFTER_HOURS ? 'offline' : 'reporting';
}

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
