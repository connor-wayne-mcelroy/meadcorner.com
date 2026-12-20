import { and, eq, inArray } from 'drizzle-orm';
import type { db } from '../drizzleClient.js';
import { ingredients } from '../db/schema.js';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Maps ingredient ids from someone else's batch to ids `ownerId` may use.
// Shared ingredients (no owner) and the owner's own map to themselves. Another
// user's private ingredient maps to the owner's ingredient with the same name
// and category, created if there isn't one, so the owner's batch never keeps a
// live reference to it: its later renames would show through, and deleting it
// would cascade into the owner's batch. Only the name and category are
// copied: the public batch shows those, never the description.
export async function ingredientIdsFor(tx: Tx, ownerId: string, ingredientIds: number[]): Promise<Map<number, number>> {
  const ids = Array.from(new Set(ingredientIds));
  const mapping = new Map<number, number>();
  if (ids.length === 0) return mapping;

  const rows = await tx
    .select({
      id: ingredients.id,
      userId: ingredients.userId,
      name: ingredients.name,
      categoryId: ingredients.categoryId,
    })
    .from(ingredients)
    .where(inArray(ingredients.id, ids));

  for (const row of rows) {
    if (row.userId === null || row.userId === ownerId) {
      mapping.set(row.id, row.id);
      continue;
    }

    const [existing] = await tx
      .select({ id: ingredients.id })
      .from(ingredients)
      .where(and(
        eq(ingredients.userId, ownerId),
        eq(ingredients.name, row.name),
        eq(ingredients.categoryId, row.categoryId),
      ))
      .orderBy(ingredients.id)
      .limit(1);

    if (existing) {
      mapping.set(row.id, existing.id);
      continue;
    }

    const [created] = await tx
      .insert(ingredients)
      .values({ userId: ownerId, name: row.name, categoryId: row.categoryId })
      .returning({ id: ingredients.id });
    mapping.set(row.id, created.id);
  }

  return mapping;
}
