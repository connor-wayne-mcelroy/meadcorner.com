import { and, eq, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '../../drizzleClient.js';
import {
  batchPhotos, bottlings, carbonationTypes, fermentationReadings, hydrometerAttachments, hydrometerReadings,
  hydrometers, ingredients, meadBatches, notes, nutrientAdditions, phReadings, stepFeeds, tastingNotes,
  temperatureReadings, units,
} from '../../db/schema.js';
import { CSV_BOM, CSV_ROW_END, csvRow, type CsvValue } from '../../utils/csv.js';
import { roundTo } from '../hydrometers/common.js';
import { READING_PAGE_SIZE } from './readingPages.js';
import { inSnapshot, type SnapshotDb } from './snapshot.js';

// One spreadsheet per batch. Every journal entry is a row with the columns
// that apply to its type filled in, oldest first. Hydrometer readings follow
// the journal as `hydrometer` rows in the same columns, so filtering on `type`
// or sorting on time puts manual and device gravity in one chartable column
// without the device's thousands of rows burying the journal.

export const BATCH_CSV_COLUMNS = [
  'local_time',
  'utc_time',
  'type',
  'gravity',
  'final_reading',
  'temperature',
  'temperature_unit',
  'ph',
  'gravity_before',
  'gravity_after',
  'volume_change',
  'volume_change_unit',
  'ingredient',
  'amount',
  'amount_unit',
  'rating',
  'bottle_count',
  'bottle_size',
  'bottle_size_unit',
  'carbonation',
  'device',
  'battery',
  'title',
  'notes',
  'url',
] as const;

type Column = typeof BATCH_CSV_COLUMNS[number];
type Entry = { at: Date; type: string; values: Partial<Record<Column, CsvValue>> };

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

// "YYYY-MM-DD HH:mm:ss" in the caller's zone, which spreadsheets parse as a
// date-time. utc_time keeps the unambiguous ISO instant alongside it.
export function localTimeFormatter(timeZone: string): (date: Date) => string {
  const format = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  return (date) => {
    const parts = Object.fromEntries(format.formatToParts(date).map((p) => [p.type, p.value]));
    return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
  };
}

// Same-instant journal entries keep a stable, readable order.
const TYPE_ORDER = ['gravity', 'temperature', 'ph', 'step_feed', 'addition', 'tasting', 'note', 'bottling', 'photo'];

const byTime = (a: Entry, b: Entry) =>
  a.at.getTime() - b.at.getTime() || TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type);

function csvLine(entry: Entry, localTime: (date: Date) => string): string {
  return csvRow(BATCH_CSV_COLUMNS.map((column) => {
    if (column === 'local_time') return localTime(entry.at);
    if (column === 'utc_time') return entry.at.toISOString();
    if (column === 'type') return entry.type;
    return entry.values[column];
  })) + CSV_ROW_END;
}

// The batch's name, or undefined when it doesn't exist or belongs to someone
// else.
export async function findOwnBatch(userId: string, batchId: number) {
  const [batch] = await db.select({ id: meadBatches.id, name: meadBatches.name })
    .from(meadBatches)
    .where(and(eq(meadBatches.id, batchId), eq(meadBatches.userId, userId)));
  return batch;
}

// Thrown on the generator's first next() when the batch is gone (deleted
// after the route checked it) by the time the snapshot reads it. streamText
// pulls the first chunk before answering, so the route can still answer 404
// rather than send a header-only CSV that looks like an empty journal.
export class BatchNotFoundError extends Error {
  constructor() {
    super('Batch not found');
    this.name = 'BatchNotFoundError';
  }
}

// The CSV as text chunks, for streaming: the header and the whole journal
// (hand-entered, so small) in the first chunk, then a chunk per page of
// hydrometer readings, fetched from a database cursor a page at a time so a
// batch with a year of device readings never sits in memory at once. Everything is read
// from one snapshot (see snapshot.ts); `signal` is the request's, so a client
// that disconnects mid-query frees the connection.
export function batchCsvChunks(userId: string, batchId: number, timeZone: string, signal?: AbortSignal): AsyncGenerator<string> {
  return inSnapshot((tx) => csvChunks(tx, userId, batchId, timeZone), signal);
}

async function* csvChunks(tx: SnapshotDb, userId: string, batchId: number, timeZone: string): AsyncGenerator<string> {
  const localTime = localTimeFormatter(timeZone);
  const header = CSV_BOM + csvRow(BATCH_CSV_COLUMNS) + CSV_ROW_END;

  // Checked again inside the snapshot: the batch may have gone since the
  // route looked. Throwing here, before the first chunk, rolls back the
  // snapshot and lets the route answer 404.
  const [batch] = await tx.select({ id: meadBatches.id })
    .from(meadBatches)
    .where(and(eq(meadBatches.id, batchId), eq(meadBatches.userId, userId)));
  if (!batch) throw new BatchNotFoundError();

  const journal = await loadJournal(tx, batchId, userId);
  yield header + journal.sort(byTime).map((entry) => csvLine(entry, localTime)).join('');

  for await (const page of deviceReadingPages(tx, batchId)) {
    yield page.map((r) => csvLine({
      at: new Date(r.recordedMs),
      type: 'hydrometer',
      values: {
        gravity: roundTo(r.specificGravityRaw + r.gravityOffset, 4),
        temperature: r.temperatureC,
        temperature_unit: r.temperatureC === null ? null : 'C',
        device: r.device,
        battery: r.battery,
      },
    }, localTime)).join('');
  }
}

type DeviceReading = {
  recordedMs: number;
  specificGravityRaw: number;
  gravityOffset: number;
  temperatureC: number | null;
  battery: number | null;
  device: string;
};

// The batch's hydrometer readings across all its attachments, oldest first,
// a page at a time. A batch can have several attachments (two devices, or one
// moved off and back), and no index gives readings in time order across
// them, so keyset pages would re-sort everything left on every page. One
// cursor sorts once and hands the rows out in pages. It lives in the
// snapshot transaction and closes with it.
async function* deviceReadingPages(tx: SnapshotDb, batchId: number): AsyncGenerator<DeviceReading[]> {
  const r = hydrometerReadings;
  const a = hydrometerAttachments;
  await tx.execute(sql`
    DECLARE batch_csv_readings NO SCROLL CURSOR FOR
    SELECT
      (extract(epoch FROM ${r.recordedAt}) * 1000)::float8 AS "recordedMs",
      ${r.specificGravityRaw}::float8 AS "specificGravityRaw",
      ${a.gravityOffset}::float8 AS "gravityOffset",
      ${r.temperatureC}::float8 AS "temperatureC",
      ${r.battery}::float8 AS "battery",
      ${hydrometers.name} AS "device"
    FROM ${r}
    JOIN ${a} ON ${a.id} = ${r.attachmentId}
    JOIN ${hydrometers} ON ${hydrometers.id} = ${a.hydrometerId}
    WHERE ${a.batchId} = ${batchId}
    ORDER BY ${r.recordedAt}, ${r.id}
  `);
  for (;;) {
    const { rows } = await tx.execute<DeviceReading>(
      sql.raw(`FETCH FORWARD ${READING_PAGE_SIZE} FROM batch_csv_readings`),
    );
    if (rows.length === 0) return;
    yield rows;
    if (rows.length < READING_PAGE_SIZE) return;
  }
}

// Every hand-entered journal entry for the batch, unsorted.
async function loadJournal(tx: SnapshotDb, batchId: number, userId: string): Promise<Entry[]> {
  const volumeUnits = alias(units, 'volume_units');
  const [
    gravityRows, temperatureRows, phRows, feedRows, additionRows, tastingRows, noteRows, bottlingRows, photoRows,
  ] = await Promise.all([
    tx.select({
      date: fermentationReadings.date,
      specificGravity: fermentationReadings.specificGravity,
      isFinal: fermentationReadings.isFinal,
      notes: fermentationReadings.notes,
    }).from(fermentationReadings).where(eq(fermentationReadings.batchId, batchId)),
    tx.select({
      date: temperatureReadings.date,
      temperature: temperatureReadings.temperature,
      unit: temperatureReadings.unit,
      notes: temperatureReadings.notes,
    }).from(temperatureReadings).where(eq(temperatureReadings.batchId, batchId)),
    tx.select({ date: phReadings.date, phValue: phReadings.phValue, notes: phReadings.notes })
      .from(phReadings)
      .where(eq(phReadings.batchId, batchId)),
    tx.select({
      date: stepFeeds.date,
      preFeedingSg: stepFeeds.preFeedingSg,
      postFeedingSg: stepFeeds.postFeedingSg,
      volumeChange: stepFeeds.volumeChange,
      volumeUnit: volumeUnits.abbreviation,
      ingredientsNote: stepFeeds.ingredientsNote,
      notes: stepFeeds.notes,
    })
      .from(stepFeeds)
      .leftJoin(volumeUnits, eq(volumeUnits.id, stepFeeds.volumeChangeUnitId))
      .where(eq(stepFeeds.batchId, batchId)),
    tx.select({
      date: nutrientAdditions.date,
      ingredient: ingredients.name,
      amount: nutrientAdditions.amount,
      unit: units.abbreviation,
      note: nutrientAdditions.note,
    })
      .from(nutrientAdditions)
      .innerJoin(ingredients, eq(ingredients.id, nutrientAdditions.ingredientId))
      .innerJoin(units, eq(units.id, nutrientAdditions.unitId))
      .where(eq(nutrientAdditions.batchId, batchId)),
    tx.select({ date: tastingNotes.date, rating: tastingNotes.rating, notes: tastingNotes.notes })
      .from(tastingNotes)
      // The owner's own notes only (see routes/batches/tastingNotes.ts).
      .where(and(eq(tastingNotes.batchId, batchId), eq(tastingNotes.userId, userId))),
    tx.select({ date: notes.date, title: notes.title, content: notes.content })
      .from(notes)
      .where(eq(notes.batchId, batchId)),
    tx.select({
      date: bottlings.date,
      bottleCount: bottlings.bottleCount,
      bottleSize: bottlings.bottleSize,
      unit: units.abbreviation,
      carbonation: carbonationTypes.name,
      notes: bottlings.notes,
    })
      .from(bottlings)
      .leftJoin(units, eq(units.id, bottlings.unitId))
      .leftJoin(carbonationTypes, eq(carbonationTypes.id, bottlings.carbonationTypeId))
      .where(eq(bottlings.batchId, batchId)),
    tx.select({ date: batchPhotos.date, createdAt: batchPhotos.createdAt, caption: batchPhotos.caption, url: batchPhotos.url })
      .from(batchPhotos)
      .where(eq(batchPhotos.batchId, batchId)),
  ]);

  return [
    ...gravityRows.map((r) => ({
      at: r.date,
      type: 'gravity',
      values: { gravity: r.specificGravity, final_reading: r.isFinal ? 'yes' : null, notes: r.notes },
    })),
    ...temperatureRows.map((r) => ({
      at: r.date,
      type: 'temperature',
      values: { temperature: r.temperature, temperature_unit: r.unit, notes: r.notes },
    })),
    ...phRows.map((r) => ({ at: r.date, type: 'ph', values: { ph: r.phValue, notes: r.notes } })),
    ...feedRows.map((r) => ({
      at: r.date,
      type: 'step_feed',
      values: {
        gravity_before: r.preFeedingSg,
        gravity_after: r.postFeedingSg,
        volume_change: r.volumeChange,
        volume_change_unit: r.volumeChange === null ? null : r.volumeUnit,
        ingredient: r.ingredientsNote,
        notes: r.notes,
      },
    })),
    ...additionRows.map((r) => ({
      at: r.date,
      type: 'addition',
      values: { ingredient: r.ingredient, amount: r.amount, amount_unit: r.unit, notes: r.note },
    })),
    ...tastingRows.map((r) => ({ at: r.date, type: 'tasting', values: { rating: r.rating, notes: r.notes } })),
    ...noteRows.map((r) => ({ at: r.date, type: 'note', values: { title: r.title, notes: r.content } })),
    ...bottlingRows.map((r) => ({
      at: r.date,
      type: 'bottling',
      values: {
        bottle_count: r.bottleCount,
        bottle_size: r.bottleSize,
        bottle_size_unit: r.unit,
        carbonation: r.carbonation,
        notes: r.notes,
      },
    })),
    ...photoRows.map((r) => ({
      at: r.date ?? r.createdAt,
      type: 'photo',
      values: { notes: r.caption, url: r.url },
    })),
  ];
}
