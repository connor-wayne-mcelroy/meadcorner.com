import type { InferResponseType } from 'hono/client';
import { ensureOk, ingredientCategoriesClient } from './honoClient';

export type IngredientCategory = InferResponseType<typeof ingredientCategoriesClient.index.$get, 200>[number];

export async function getIngredientCategories(): Promise<IngredientCategory[]> {
  const res = await ingredientCategoriesClient.index.$get();
  await ensureOk(res, `Failed to fetch ingredient categories: ${res.status}`);
  return res.json();
}
