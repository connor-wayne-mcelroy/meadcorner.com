import { gallonsFrom } from '../utils/volume.js';
import { asc, eq, inArray } from 'drizzle-orm';
import { db } from '../drizzleClient.js';
import { fermentationReadings, stepFeeds, units } from '../db/schema.js';
import {
  buildGravitySeries,
  calculateBatchAbv,
  getFermentationStatus,
  type FermentationReading,
  type FermentationStatus,
  type StepFeedInput,
} from '../utils/fermentation.js';

export function toFermentationReading(row: {
  date: Date;
  specificGravity: number;
  isFinal: boolean;
}): FermentationReading {
  return {
    date: row.date.toISOString(),
    specificGravity: Number(row.specificGravity),
    isFinal: row.isFinal,
  };
}

// A feed's volume change is stored in whatever unit the user picked for it,
// but the ABV it weights is worked out in gallons, like the batch's own volume.
// With no unit chosen the amount is taken as gallons, as it always has been.
export function toStepFeedInput(row: {
  date: Date;
  preFeedingSg: number;
  postFeedingSg: number;
  volumeChange: number | null;
  volumeChangeUnitKey: string | null;
}): StepFeedInput {
  let volumeChangeGal: number | undefined;
  if (row.volumeChange !== null) {
    const amount = Number(row.volumeChange);
    volumeChangeGal = gallonsFrom(amount, row.volumeChangeUnitKey);
  }
  return {
    date: row.date.toISOString(),
    preFeedingSg: Number(row.preFeedingSg),
    postFeedingSg: Number(row.postFeedingSg),
    volumeChangeGal,
  };
}

// Step feeds for the given batches, with the key of the unit each volume change
// was entered in, ordered by date with id breaking ties.
export function loadStepFeedRows(batchIds: number[]) {
  return db
    .select({
      batchId: stepFeeds.batchId,
      date: stepFeeds.date,
      preFeedingSg: stepFeeds.preFeedingSg,
      postFeedingSg: stepFeeds.postFeedingSg,
      volumeChange: stepFeeds.volumeChange,
      volumeChangeUnitKey: units.key,
    })
    .from(stepFeeds)
    .leftJoin(units, eq(units.id, stepFeeds.volumeChangeUnitId))
    .where(inArray(stepFeeds.batchId, batchIds))
    .orderBy(asc(stepFeeds.date), asc(stepFeeds.id));
}

// Fermentation status for a whole batch list in two queries, however many
// batches there are. Completed batches are reported as complete without
// loading their readings: nothing in them could change the answer.
export async function loadFermentationStatuses(
  batches: { id: number; fermentationCompleted: boolean; gallons: number }[]
): Promise<Map<number, FermentationStatus>> {
  const statuses = new Map<number, FermentationStatus>();
  const openBatches: { id: number; gallons: number }[] = [];

  for (const batch of batches) {
    if (batch.fermentationCompleted) {
      statuses.set(batch.id, getFermentationStatus([], { fermentationCompleted: true, abv: null }));
    } else {
      openBatches.push(batch);
    }
  }

  const openIds = openBatches.map((batch) => batch.id);

  if (openIds.length === 0) return statuses;

  // Ordered as the single-batch stats endpoint orders them, so ties between
  // same-timestamp entries resolve the same way in both places.
  const [readingRows, stepFeedRows] = await Promise.all([
    db
      .select({
        batchId: fermentationReadings.batchId,
        date: fermentationReadings.date,
        specificGravity: fermentationReadings.specificGravity,
        isFinal: fermentationReadings.isFinal,
      })
      .from(fermentationReadings)
      .where(inArray(fermentationReadings.batchId, openIds))
      .orderBy(asc(fermentationReadings.date), asc(fermentationReadings.id)),
    loadStepFeedRows(openIds),
  ]);

  const readingsByBatch = new Map<number, FermentationReading[]>();
  for (const row of readingRows) {
    const list = readingsByBatch.get(row.batchId) ?? [];
    list.push(toFermentationReading(row));
    readingsByBatch.set(row.batchId, list);
  }

  const stepFeedsByBatch = new Map<number, StepFeedInput[]>();
  for (const row of stepFeedRows) {
    const list = stepFeedsByBatch.get(row.batchId) ?? [];
    list.push(toStepFeedInput(row));
    stepFeedsByBatch.set(row.batchId, list);
  }

  for (const { id, gallons } of openBatches) {
    const batchStepFeeds = stepFeedsByBatch.get(id) ?? [];
    const series = buildGravitySeries(readingsByBatch.get(id) ?? [], batchStepFeeds);
    const { abv } = calculateBatchAbv({
      series,
      stepFeeds: batchStepFeeds,
      initialVolumeGal: Number(gallons),
      atLatestGravity: true,
    });
    statuses.set(id, getFermentationStatus(series, { fermentationCompleted: false, abv }));
  }

  return statuses;
}
