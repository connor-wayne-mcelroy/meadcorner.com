import { db } from '../drizzleClient.js';
import { meadBatches, bottlings, batchIngredients, ingredients, nutrientAdditions, stepFeeds } from '../db/schema.js';
import { and, eq, isNull, or } from 'drizzle-orm';

export async function userOwnsBatch(batchId: number, userId: string): Promise<boolean> {
  const result = await db
    .select({ id: meadBatches.id })
    .from(meadBatches)
    .leftJoin(bottlings, eq(bottlings.batchId, meadBatches.id))
    .where(and(eq(meadBatches.id, batchId), eq(meadBatches.userId, userId)))
    .limit(1);
  return result.length > 0;
}

export async function userOwnsBottling(bottlingId: number, userId: string): Promise<boolean> {
  const result = await db
    .select({ id: bottlings.id })
    .from(bottlings)
    .innerJoin(meadBatches, eq(bottlings.batchId, meadBatches.id))
    .where(and(eq(bottlings.id, bottlingId), eq(meadBatches.userId, userId)))
    .limit(1);
  return result.length > 0;
}

export async function userOwnsBatchIngredient(ingredientId: number, userId: string): Promise<boolean> {
  const result = await db
    .select({ id: batchIngredients.id })
    .from(batchIngredients)
    .innerJoin(meadBatches, eq(batchIngredients.batchId, meadBatches.id))
    .where(and(eq(batchIngredients.id, ingredientId), eq(meadBatches.userId, userId)))
    .limit(1);
  return result.length > 0;
}

export async function userOwnsNutrientAddition(additionId: number, userId: string): Promise<boolean> {
  const result = await db
    .select({ id: nutrientAdditions.id })
    .from(nutrientAdditions)
    .innerJoin(meadBatches, eq(nutrientAdditions.batchId, meadBatches.id))
    .where(and(eq(nutrientAdditions.id, additionId), eq(meadBatches.userId, userId)))
    .limit(1);
  return result.length > 0;
}

export async function userOwnsStepFeed(stepFeedId: number, userId: string): Promise<boolean> {
  const result = await db
    .select({ id: stepFeeds.id })
    .from(stepFeeds)
    .innerJoin(meadBatches, eq(stepFeeds.batchId, meadBatches.id))
    .where(and(eq(stepFeeds.id, stepFeedId), eq(meadBatches.userId, userId)))
    .limit(1);
  return result.length > 0;
}

// An ingredient a user may put in a batch: a shared one (no owner) or their own.
// The same rule as GET /api/ingredients, so a private ingredient's name can't be
// read through another account's batch.
export async function userCanUseIngredient(ingredientId: number, userId: string): Promise<boolean> {
  const result = await db
    .select({ id: ingredients.id })
    .from(ingredients)
    .where(and(eq(ingredients.id, ingredientId), or(isNull(ingredients.userId), eq(ingredients.userId, userId))))
    .limit(1);
  return result.length > 0;
}
