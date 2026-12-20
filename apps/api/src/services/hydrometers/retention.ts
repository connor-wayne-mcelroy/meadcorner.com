import { errorCategory } from '../../middleware/errorHandler.js';
import { sql } from 'drizzle-orm';
import { db } from '../../drizzleClient.js';
import { hydrometerReadings } from '../../db/schema.js';
import { UNATTACHED_RETENTION_DAYS } from './common.js';

const RUN_INTERVAL_MS = 60 * 60 * 1000;
const BATCH_SIZE = 1000;
const MAX_BATCHES_PER_RUN = 10;

let lastRunStartedAt = 0;
let running = false;

// Deletes unattached readings older than the retention window. Opportunistic
// until scheduled jobs exist (plan Phase 3): triggered by ingest at most once
// an hour per process, outside the ingest transaction, in bounded batches.
// Never throws; a failed cleanup must not affect an accepted reading.
export async function maybeRunRetentionCleanup(now: number = Date.now()): Promise<number> {
  if (running || now - lastRunStartedAt < RUN_INTERVAL_MS) return 0;
  running = true;
  lastRunStartedAt = now;
  let deleted = 0;
  try {
    for (let i = 0; i < MAX_BATCHES_PER_RUN; i++) {
      // The predicate is repeated on the outer DELETE on purpose. If a
      // backfill attaches a selected row while this waits on its lock,
      // Postgres re-evaluates the outer WHERE against the committed row and
      // skips it; checking only the id would delete a just-attached reading.
      const result = await db.execute(sql`
        DELETE FROM ${hydrometerReadings}
        WHERE ${hydrometerReadings.id} IN (
          SELECT ${hydrometerReadings.id} FROM ${hydrometerReadings}
          WHERE ${hydrometerReadings.attachmentId} IS NULL
            AND ${hydrometerReadings.recordedAt} < now() - make_interval(days => ${UNATTACHED_RETENTION_DAYS})
          LIMIT ${BATCH_SIZE}
        )
          AND ${hydrometerReadings.attachmentId} IS NULL
          AND ${hydrometerReadings.recordedAt} < now() - make_interval(days => ${UNATTACHED_RETENTION_DAYS})
      `);
      const count = result.rowCount ?? 0;
      deleted += count;
      if (count < BATCH_SIZE) break;
    }
  } catch (err) {
    console.error('[Hydrometers] Retention cleanup failed:', errorCategory(err));
  } finally {
    running = false;
  }
  return deleted;
}

// Test hook: allow the next call to run immediately.
export function resetRetentionThrottle(): void {
  lastRunStartedAt = 0;
}
