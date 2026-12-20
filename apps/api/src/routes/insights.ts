import { Hono } from 'hono';
import { db } from '../drizzleClient.js';
import {
  meadBatches,
  bottlings,
  tastingNotes,
  batchIngredients,
  ingredients,
  fermentationReadings,
  batchPhotos,
  units
} from '../db/schema.js';
import { and, eq, desc, sql } from 'drizzle-orm';
import type { Variables } from '../types.js';
import {
  calculateBatchAbv,
  buildGravitySeries,
  type FermentationReading,
  type StepFeedInput
} from '../utils/fermentation.js';
import { loadStepFeedRows, toStepFeedInput } from '../services/fermentationStatus.js';

const insightsRouter = new Hono<{ Variables: Variables }>()
  .get('/overview', async (c) => {
    const user = c.get('user');

    const [batchStats] = await db
      .select({
        totalGallons: sql<number>`SUM(CAST(${meadBatches.gallons} AS numeric))`,
        totalBatches: sql<number>`COUNT(*)`,
        avgBatchSize: sql<number>`AVG(CAST(${meadBatches.gallons} AS numeric))`,
        publicCount: sql<number>`SUM(CASE WHEN ${meadBatches.isPublic} THEN 1 ELSE 0 END)`,
        activeFermentations: sql<number>`SUM(CASE WHEN ${meadBatches.fermentationCompleted} = false THEN 1 ELSE 0 END)`,
        completedFermentations: sql<number>`SUM(CASE WHEN ${meadBatches.fermentationCompleted} = true THEN 1 ELSE 0 END)`,
        totalPublicImports: sql<number>`SUM(CAST(${meadBatches.publicImportCount} AS numeric))`,
        totalPublicViews: sql<number>`SUM(CAST(${meadBatches.publicViewCount} AS numeric))`
      })
      .from(meadBatches)
      .where(eq(meadBatches.userId, user.id));

    const [bottleStats] = await db
      .select({ totalBottles: sql<number>`COALESCE(SUM(${bottlings.bottleCount}), 0)` })
      .from(bottlings)
      .innerJoin(meadBatches, eq(bottlings.batchId, meadBatches.id))
      .where(eq(meadBatches.userId, user.id));

    const [ratingStats] = await db
      .select({ avgRating: sql<number>`AVG(${tastingNotes.rating})` })
      .from(tastingNotes)
      .where(eq(tastingNotes.userId, user.id));

    const percentPublic = batchStats.totalBatches
      ? (Number(batchStats.publicCount) / Number(batchStats.totalBatches)) * 100
      : 0;

    return c.json({
      totalGallonsBrewed: Number(batchStats.totalGallons) || 0,
      totalBatches: Number(batchStats.totalBatches) || 0,
      avgBatchSize: Number(batchStats.avgBatchSize) || 0,
      totalBottles: Number(bottleStats.totalBottles) || 0,
      avgRating: Number(ratingStats.avgRating) || 0,
      percentPublicBatches: percentPublic,
      activeFermentations: Number(batchStats.activeFermentations) || 0,
      completedFermentations: Number(batchStats.completedFermentations) || 0,
      totalPublicImports: Number(batchStats.totalPublicImports) || 0,
      totalPublicViews: Number(batchStats.totalPublicViews) || 0
    });
  })
  .get('/fermentation-trends', async (c) => {
    const user = c.get('user');

    const rows = await db
      .select({
        batchId: meadBatches.id,
        name: meadBatches.name,
        startDate: meadBatches.startDate,
        gallons: meadBatches.gallons,
        readingDate: fermentationReadings.date,
        sg: fermentationReadings.specificGravity,
        isFinal: fermentationReadings.isFinal
      })
      .from(meadBatches)
      .leftJoin(
        fermentationReadings,
        eq(meadBatches.id, fermentationReadings.batchId)
      )
      .where(eq(meadBatches.userId, user.id))
      .orderBy(meadBatches.id, fermentationReadings.date, fermentationReadings.id);

    const map = new Map<number, {
      batchId: number;
      name: string;
      startDate: string;
      gallons: number;
      sgReadings: { date: string; sg: number }[];
      finalSG?: number;
      estABV?: number;
      effectiveOG?: number;
    }>();

    // Kept alongside the response rows because sgReadings drops the isFinal
    // flag that FG derivation needs.
    const readingsByBatch = new Map<number, FermentationReading[]>();

    for (const row of rows) {
      let item = map.get(row.batchId);
      if (!item) {
        item = {
          batchId: row.batchId,
          name: row.name,
          startDate: row.startDate.toISOString(),
          gallons: Number(row.gallons),
          sgReadings: []
        };
        map.set(row.batchId, item);
      }
      if (row.readingDate) {
        const reading: FermentationReading = {
          date: row.readingDate.toISOString(),
          specificGravity: Number(row.sg),
          isFinal: row.isFinal ?? false,
        };
        const list = readingsByBatch.get(row.batchId) ?? [];
        list.push(reading);
        readingsByBatch.set(row.batchId, list);
        item.sgReadings.push({ date: reading.date, sg: reading.specificGravity });
        if (row.isFinal && item.finalSG === undefined) {
          item.finalSG = Number(row.sg);
        }
      }
    }

    const batchIds = Array.from(map.keys());
    const stepFeedsByBatch = new Map<number, StepFeedInput[]>();
    if (batchIds.length > 0) {
      // id breaks ties so feeds sharing a timestamp keep a stable order.
      // buildGravitySeries preserves input order for equal dates and FG is read
      // off the end, so without this the ABV here could disagree with the batch
      // stats endpoint from one request to the next.
      // Volumes entered in liters are converted to gallons there, as the batch stats do.
      const allStepFeeds = await loadStepFeedRows(batchIds);
      for (const s of allStepFeeds) {
        const list = stepFeedsByBatch.get(s.batchId) ?? [];
        list.push(toStepFeedInput(s));
        stepFeedsByBatch.set(s.batchId, list);
      }
    }

    for (const item of map.values()) {
      const stepFeedInputs = stepFeedsByBatch.get(item.batchId) ?? [];
      const series = buildGravitySeries(
        readingsByBatch.get(item.batchId) ?? [],
        stepFeedInputs
      );

      // Keep the chart readings-only. Use the same merged observations and
      // volume corrections as the batch stats endpoint for the numbers.
      const { abv, effectiveOG } = calculateBatchAbv({
        series,
        initialVolumeGal: item.gallons,
        stepFeeds: stepFeedInputs,
      });
      if (abv !== null) item.estABV = abv;
      if (effectiveOG !== null) item.effectiveOG = effectiveOG;
    }

    return c.json(Array.from(map.values()));
  })
  .get('/ingredient-usage', async (c) => {
    const user = c.get('user');

    const topIngredients = await db
      .select({
        name: ingredients.name,
        totalAmount: sql<number>`SUM(CAST(${batchIngredients.amount} AS numeric))`,
        unit: units.abbreviation,
        batchCount: sql<number>`COUNT(DISTINCT ${batchIngredients.batchId})`
      })
      .from(batchIngredients)
      .innerJoin(ingredients, eq(batchIngredients.ingredientId, ingredients.id))
      .innerJoin(units, eq(batchIngredients.unitId, units.id))
      .innerJoin(meadBatches, eq(batchIngredients.batchId, meadBatches.id))
      .where(eq(meadBatches.userId, user.id))
      .groupBy(ingredients.name, units.abbreviation)
      .orderBy(desc(sql<number>`COUNT(DISTINCT ${batchIngredients.batchId})`))
      .limit(5);

    return c.json({
      topIngredients: topIngredients.map(t => ({
        name: t.name,
        totalAmount: Number(t.totalAmount),
        averageAmount: Math.round((Number(t.totalAmount) / Number(t.batchCount)) * 100) / 100,
        unit: t.unit
      }))
    });
  })
  .get('/tasting-feedback', async (c) => {
    const user = c.get('user');

    const [avg] = await db
      .select({ avgRating: sql<number>`AVG(${tastingNotes.rating})` })
      .from(tastingNotes)
      .where(eq(tastingNotes.userId, user.id));

    const ratingsOverTime = await db
      .select({
        month: sql<string>`TO_CHAR(date_trunc('month', ${tastingNotes.date}), 'YYYY-MM')`,
        avgRating: sql<number>`AVG(${tastingNotes.rating})`
      })
      .from(tastingNotes)
      .where(eq(tastingNotes.userId, user.id))
      .groupBy(sql`date_trunc('month', ${tastingNotes.date})`)
      .orderBy(sql`date_trunc('month', ${tastingNotes.date})`);

    const recentNotes = await db
      .select({
        date: tastingNotes.date,
        batchName: meadBatches.name,
        rating: tastingNotes.rating,
        notes: tastingNotes.notes
      })
      .from(tastingNotes)
      .innerJoin(meadBatches, eq(tastingNotes.batchId, meadBatches.id))
      // Own batches only: a note left on someone else's batch must not show its name.
      .where(and(eq(tastingNotes.userId, user.id), eq(meadBatches.userId, user.id)))
      .orderBy(desc(tastingNotes.date))
      .limit(5);

    return c.json({
      avgRating: Number(avg.avgRating) || 0,
      ratingsOverTime: ratingsOverTime.map(r => ({
        month: r.month,
        avgRating: Number(r.avgRating)
      })),
      recentNotes: recentNotes.map(n => ({
        date: n.date.toISOString(),
        batchName: n.batchName,
        rating: n.rating,
        notes: n.notes || ''
      }))
    });
  })
  .get('/photo-activity', async (c) => {
    const user = c.get('user');

    const [total] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(batchPhotos)
      .where(eq(batchPhotos.userId, user.id));

    const uploads = await db
      .select({
        month: sql<string>`TO_CHAR(date_trunc('month', COALESCE(${batchPhotos.date}, ${batchPhotos.createdAt})), 'YYYY-MM')`,
        count: sql<number>`COUNT(*)`
      })
      .from(batchPhotos)
      .where(eq(batchPhotos.userId, user.id))
      .groupBy(sql`date_trunc('month', COALESCE(${batchPhotos.date}, ${batchPhotos.createdAt}))`)
      .orderBy(sql`date_trunc('month', COALESCE(${batchPhotos.date}, ${batchPhotos.createdAt}))`);

    const topBatches = await db
      .select({
        name: meadBatches.name,
        count: sql<number>`COUNT(*)`
      })
      .from(batchPhotos)
      .innerJoin(meadBatches, eq(batchPhotos.batchId, meadBatches.id))
      .where(eq(batchPhotos.userId, user.id))
      .groupBy(meadBatches.name)
      .orderBy(desc(sql<number>`COUNT(*)`))
      .limit(5);

    return c.json({
      totalPhotos: Number(total.count) || 0,
      uploadsOverTime: uploads.map(u => ({ month: u.month, count: Number(u.count) })),
      topBatchesByPhotos: topBatches.map(t => ({ name: t.name, count: Number(t.count) }))
    });
  });

export type InsightsType = typeof insightsRouter;
export default insightsRouter;
