import { and, asc, sql, type SQL } from 'drizzle-orm';
import { hydrometerReadings } from '../../db/schema.js';
import type { SnapshotDb } from './snapshot.js';

// Hydrometer readings are the only unbounded data (a RAPT Pill reports every
// 15 minutes), so exports read them in keyset pages and stream each page
// instead of loading them all.
export const READING_PAGE_SIZE = 2000;

export type ReadingRow = {
  id: number;
  attachmentId: number | null;
  recordedAt: Date;
  cursorAt: string;
  specificGravityRaw: number;
  temperatureC: number | null;
  battery: number | null;
  rssi: number | null;
};

// Readings matching `where`, oldest first (ties broken on id), a page at a
// time.
export async function* readingPages(
  tx: SnapshotDb,
  where: SQL,
  pageSize = READING_PAGE_SIZE,
): AsyncGenerator<ReadingRow[]> {
  // The cursor keeps the timestamp as Postgres text: it has microseconds,
  // which a JS Date would round away. The >= lets the (…, recorded_at) index
  // skip earlier pages; the row comparison breaks ties on id.
  let after: { recordedAt: string; id: number } | null = null;
  for (;;) {
    const cursor: SQL | undefined = after === null ? undefined : sql`${hydrometerReadings.recordedAt} >= ${after.recordedAt}::timestamptz
      AND (${hydrometerReadings.recordedAt}, ${hydrometerReadings.id}) > (${after.recordedAt}::timestamptz, ${after.id})`;
    const page: ReadingRow[] = await tx.select({
      id: hydrometerReadings.id,
      attachmentId: hydrometerReadings.attachmentId,
      recordedAt: hydrometerReadings.recordedAt,
      cursorAt: sql<string>`${hydrometerReadings.recordedAt}::text`,
      specificGravityRaw: hydrometerReadings.specificGravityRaw,
      temperatureC: hydrometerReadings.temperatureC,
      battery: hydrometerReadings.battery,
      rssi: hydrometerReadings.rssi,
    })
      .from(hydrometerReadings)
      .where(cursor ? and(where, cursor) : where)
      .orderBy(asc(hydrometerReadings.recordedAt), asc(hydrometerReadings.id))
      .limit(pageSize);
    if (page.length === 0) return;
    yield page;
    if (page.length < pageSize) return;
    const last = page[page.length - 1];
    after = { recordedAt: last.cursorAt, id: last.id };
  }
}
