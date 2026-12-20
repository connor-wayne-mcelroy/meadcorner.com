import { Hono } from 'hono';
import { db } from '../../drizzleClient.js';
import { meadBatches, fermentationReadings } from '../../db/schema.js';
import { eq, and, asc } from 'drizzle-orm';
import type { Variables } from '../../types.js';
import {
  calculateAttenuation,
  calculateBatchAbv,
  calculateFermentationRate,
  buildGravitySeries,
  deriveOg,
  deriveFg,
  hasEnoughGravityData,
  getFermentationStatus,
  getLastDelta,
  getDaysSinceLastReading,
  type FermentationStats,
  type StepFeedInput
} from '../../utils/fermentation.js';
import { loadStepFeedRows, toFermentationReading, toStepFeedInput } from '../../services/fermentationStatus.js';

const fermentationStatsRouter = new Hono<{ Variables: Variables }>()
  .get('/:batchId/fermentation-stats', async (c) => {
    const user = c.get('user');
    const batchId = parseInt(c.req.param('batchId'));

    const batch = await db.query.meadBatches.findFirst({
      where: and(
        eq(meadBatches.id, batchId),
        eq(meadBatches.userId, user.id)
      )
    });

    if (!batch) {
      return c.json({ error: 'Batch not found' }, 404);
    }

    // id breaks ties so two readings logged with the same timestamp can't swap
    // places between requests — FG is read off the end of the series.
    const readings = await db.query.fermentationReadings.findMany({
      where: eq(fermentationReadings.batchId, batchId),
      orderBy: [asc(fermentationReadings.date), asc(fermentationReadings.id)]
    });

    const stepFeedRows = await loadStepFeedRows([batchId]);

    const formattedReadings = readings.map(toFermentationReading);
    const stepFeedInputs: StepFeedInput[] = stepFeedRows.map(toStepFeedInput);

    const gravitySeries = buildGravitySeries(formattedReadings, stepFeedInputs);
    const hasEnoughData = hasEnoughGravityData(gravitySeries);

    const og = deriveOg(gravitySeries);
    const fg = deriveFg(gravitySeries);

    const { abv, effectiveOG } = calculateBatchAbv({
      series: gravitySeries,
      stepFeeds: stepFeedInputs,
      initialVolumeGal: Number(batch.gallons),
    });

    // Both are measured against effectiveOG when the batch was step fed, so
    // the sugar added mid-ferment counts as something the yeast worked
    // through. Clients must not re-derive these from the raw series: the naive
    // og-to-fg formulas read a post-feeding SG as fermentation going backwards.
    let attenuation: number | null = null;
    let fermentationRate: number | null = null;
    if (hasEnoughData && og !== null && fg !== null) {
      const startingGravity = effectiveOG ?? og;
      attenuation = calculateAttenuation(startingGravity, fg);
      fermentationRate = calculateFermentationRate({
        series: gravitySeries,
        startingGravity,
        fg,
      });
    }

    const stats: FermentationStats = {
      readings: formattedReadings,
      gravitySeries,
      hasEnoughData,
      abv,
      attenuation,
      fermentationRate,
      effectiveOG,
      status: getFermentationStatus(gravitySeries, {
        fermentationCompleted: batch.fermentationCompleted,
        abv: calculateBatchAbv({
          series: gravitySeries,
          stepFeeds: stepFeedInputs,
          initialVolumeGal: Number(batch.gallons),
          atLatestGravity: true,
        }).abv,
      }),
      og,
      fg,
      lastDelta: getLastDelta(gravitySeries),
      daysSinceLastReading: getDaysSinceLastReading(gravitySeries),
      stepFeedCount: stepFeedRows.length,
    };

    return c.json(stats);
  });

export default fermentationStatsRouter;
