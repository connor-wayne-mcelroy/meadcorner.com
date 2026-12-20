import { db } from '../drizzleClient.js';
import {
  meadBatches, fermentationReadings, batchPhotos, tastingNotes, batchIngredients,
  nutrientAdditions, ingredients, units, bottlings, carbonationTypes, ingredientCategories,
  phReadings, notes, batchLikes
} from '../db/schema.js';
import { and, eq, desc, count } from 'drizzle-orm';

export interface BatchDetails {
  batch: {
    id: number;
    name: string;
    description: string | null;
    gallons: number;
    startDate: Date;
    createdAt: Date;
    updatedAt: Date;
    isPublic: boolean;
    showInCommunity: boolean;
    fermentationCompleted: boolean;
    fermentationCompletedAt: Date | null;
    recipeInstructions: string | null;
    color: string | null;
    preferredVolumeUnitId: number | null;
    unitAbbreviation: string | null;
    unitName: string | null;
    unitKey: string | null;
    likeCount: number;
  };
  readings: Array<{
    id: number;
    batchId: number;
    readingDate: Date;
    specificGravity: number;
    isFinal: boolean;
    notes: string | null;
  }>;
  photos: Array<{
    id: number;
    batchId: number;
    url: string;
    caption: string | null;
    date: Date | null;
    createdAt: Date;
  }>;
  tastingNotes: Array<{
    id: number;
    batchId: number;
    date: Date;
    rating: number | null;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
  }>;
  notes: Array<{
    id: number;
    batchId: number;
    title: string | null;
    content: string;
    date: Date;
    createdAt: Date;
    updatedAt: Date;
  }>;
  additions: Array<{
    id: number;
    batchId: number;
    ingredientId: number;
    ingredientName: string;
    amount: number;
    unitId: number;
    unitName: string;
    addedAt: Date;
    note: string | null;
    createdAt: Date;
  }>;
  batchIngredients: Array<{
    id: number;
    batchId: number;
    ingredientId: number;
    ingredientName: string;
    amount: number;
    unitId: number;
    unitName: string;
    notes: string | null;
    categoryName: string;
  }>;
  bottlings: Array<{
    id: number;
    batchId: number;
    date: Date;
    bottleCount: number | null;
    bottleSize: number | null;
    unitId: number | null;
    unitName: string | null;
    unitAbbreviation: string | null;
    carbonationTypeName: string | null;
    carbonationTypeId: number | null;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
  }>;
  phReadings: Array<{
    id: number;
    batchId: number;
    readingDate: Date;
    phValue: number;
    notes: string | null;
    createdAt: Date;
  }>;
}

export async function fetchBatchDetails(batchId: number): Promise<BatchDetails> {
  // Get the batch with unit information
  const batchData = await db.select({
    id: meadBatches.id,
    name: meadBatches.name,
    description: meadBatches.description,
    gallons: meadBatches.gallons,
    startDate: meadBatches.startDate,
    createdAt: meadBatches.createdAt,
    updatedAt: meadBatches.updatedAt,
    isPublic: meadBatches.isPublic,
    showInCommunity: meadBatches.showInCommunity,
    fermentationCompleted: meadBatches.fermentationCompleted,
    fermentationCompletedAt: meadBatches.fermentationCompletedAt,
    recipeInstructions: meadBatches.recipeInstructions,
    color: meadBatches.color,
    preferredVolumeUnitId: meadBatches.preferredVolumeUnitId,
    unitAbbreviation: units.abbreviation,
    unitName: units.name,
    unitKey: units.key,
    // Read for the tasting-note filter below, and never returned.
    ownerId: meadBatches.userId,
  })
    .from(meadBatches)
    .leftJoin(units, eq(meadBatches.preferredVolumeUnitId, units.id))
    .where(eq(meadBatches.id, batchId))
    .limit(1);

  const row = batchData[0];
  if (!row) {
    throw new Error('Batch not found');
  }
  const { ownerId, ...batch } = row;

  // Get related data
  const [readings, photos, tastingNotesData, plainNotesData, additions, batchIngs, bottlingEvents, phReadingsData, likeCountRows] = await Promise.all([
    db.query.fermentationReadings.findMany({
      where: eq(fermentationReadings.batchId, batchId),
      orderBy: (readings) => readings.date,
    }),
    db.query.batchPhotos.findMany({
      where: eq(batchPhotos.batchId, batchId),
      orderBy: (photos) => photos.createdAt,
    }),
    db.query.tastingNotes.findMany({
      // Only the owner's notes: notes other users added before PR #46 stay off
      // the public and tag pages.
      where: and(eq(tastingNotes.batchId, batchId), eq(tastingNotes.userId, ownerId)),
      orderBy: (tastingNotes) => tastingNotes.date,
    }),
    db.query.notes.findMany({
      where: eq(notes.batchId, batchId),
      orderBy: (notes) => notes.date,
    }),
    db.select({
      id: nutrientAdditions.id,
      batchId: nutrientAdditions.batchId,
      ingredientId: nutrientAdditions.ingredientId,
      ingredientName: ingredients.name,
      amount: nutrientAdditions.amount,
      unitId: nutrientAdditions.unitId,
      unitName: units.abbreviation,
      date: nutrientAdditions.date,
      note: nutrientAdditions.note,
      createdAt: nutrientAdditions.createdAt
    })
      .from(nutrientAdditions)
      .innerJoin(ingredients, eq(nutrientAdditions.ingredientId, ingredients.id))
      .innerJoin(units, eq(nutrientAdditions.unitId, units.id))
      .where(eq(nutrientAdditions.batchId, batchId))
      .orderBy(desc(nutrientAdditions.date)),
    db.select({
      id: batchIngredients.id,
      batchId: batchIngredients.batchId,
      ingredientId: batchIngredients.ingredientId,
      ingredientName: ingredients.name,
      amount: batchIngredients.amount,
      unitId: batchIngredients.unitId,
      unitName: units.abbreviation,
      notes: batchIngredients.notes,
      categoryName: ingredientCategories.name
    })
      .from(batchIngredients)
      .innerJoin(ingredients, eq(batchIngredients.ingredientId, ingredients.id))
      .innerJoin(units, eq(batchIngredients.unitId, units.id))
      .innerJoin(ingredientCategories, eq(ingredients.categoryId, ingredientCategories.id))
      .where(eq(batchIngredients.batchId, batchId))
      .orderBy(desc(batchIngredients.id)),
    db.select({
      id: bottlings.id,
      batchId: bottlings.batchId,
      date: bottlings.date,
      bottleCount: bottlings.bottleCount,
      bottleSize: bottlings.bottleSize,
      unitId: bottlings.unitId,
      unitName: units.name,
      unitAbbreviation: units.abbreviation,
      carbonationTypeName: carbonationTypes.name,
      carbonationTypeId: bottlings.carbonationTypeId,
      notes: bottlings.notes,
      createdAt: bottlings.createdAt,
      updatedAt: bottlings.updatedAt
    })
      .from(bottlings)
      .leftJoin(units, eq(bottlings.unitId, units.id))
      .leftJoin(carbonationTypes, eq(bottlings.carbonationTypeId, carbonationTypes.id))
      .where(eq(bottlings.batchId, batchId))
      .orderBy(bottlings.date),
    db.query.phReadings.findMany({
      where: eq(phReadings.batchId, batchId),
      orderBy: (readings) => readings.date,
    }),
    db.select({ value: count() })
      .from(batchLikes)
      .where(eq(batchLikes.batchId, batchId)),
  ]);

  const likeCount = likeCountRows[0]?.value ?? 0;

  const sanitizedPhotos = photos.map((p) => ({
    id: p.id,
    batchId: p.batchId,
    url: p.url,
    caption: p.caption,
    date: p.date,
    createdAt: p.createdAt,
  }));

  const sanitizedTastingNotes = tastingNotesData.map((n) => ({
    id: n.id,
    batchId: n.batchId,
    date: n.date,
    rating: n.rating,
    notes: n.notes,
    createdAt: n.createdAt,
    updatedAt: n.updatedAt,
  }));

  const sanitizedPlainNotes = plainNotesData.map((n) => ({
    id: n.id,
    batchId: n.batchId,
    title: n.title,
    content: n.content,
    date: n.date,
    createdAt: n.createdAt,
    updatedAt: n.updatedAt,
  }));

  // Include both date and addedAt for API backwards compatibility
  const additionsWithCompat = additions.map((a) => ({
    ...a,
    date: a.date,
    addedAt: a.date, // Backwards compatibility
  }));

  // Include both date and readingDate for API backwards compatibility
  const readingsWithCompat = readings.map((r) => ({
    ...r,
    date: r.date,
    readingDate: r.date, // Backwards compatibility
  }));

  // Include both date and readingDate for phReadings API backwards compatibility
  const phReadingsWithCompat = phReadingsData.map((r) => ({
    ...r,
    date: r.date,
    readingDate: r.date, // Backwards compatibility
  }));

  return {
    batch: {
      id: batch.id,
      name: batch.name,
      description: batch.description,
      gallons: batch.gallons,
      startDate: batch.startDate,
      createdAt: batch.createdAt,
      updatedAt: batch.updatedAt,
      isPublic: batch.isPublic,
      showInCommunity: batch.showInCommunity,
      recipeInstructions: batch.recipeInstructions,
      fermentationCompleted: batch.fermentationCompleted,
      fermentationCompletedAt: batch.fermentationCompletedAt,
      color: batch.color,
      preferredVolumeUnitId: batch.preferredVolumeUnitId,
      unitAbbreviation: batch.unitAbbreviation,
      unitName: batch.unitName,
      unitKey: batch.unitKey,
      likeCount,
    },
    readings: readingsWithCompat,
    photos: sanitizedPhotos,
    tastingNotes: sanitizedTastingNotes,
    notes: sanitizedPlainNotes,
    additions: additionsWithCompat,
    batchIngredients: batchIngs,
    bottlings: bottlingEvents,
    phReadings: phReadingsWithCompat,
  };
} 