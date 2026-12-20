import type { InferResponseType } from 'hono/client';
import { ensureOk, ingredientsClient } from './honoClient';
import type { CreateIngredient, UpdateIngredient } from '../schemas/ingredients';

export type IngredientList = InferResponseType<typeof ingredientsClient.index.$get, 200>;
export type Ingredient = IngredientList[number];

export async function getIngredients(): Promise<Ingredient[]> {
  const res = await ingredientsClient.index.$get();
  await ensureOk(res, `Failed to fetch ingredients: ${res.status}`);
  return (await res.json()) as Ingredient[];
}

export async function createIngredient(data: CreateIngredient): Promise<Ingredient> {
  // Client CreateIngredient permits optional categoryId; server requires it.
  // Drift surfaced by RPC migration — client schema should be tightened.
  const res = await ingredientsClient.index.$post({
    json: data as { name: string; categoryId: number; description?: string | null },
  });
  await ensureOk(res, `Failed to create ingredient: ${res.status}`);
  return (await res.json()) as Ingredient;
}

export async function updateIngredient(id: number, data: UpdateIngredient): Promise<Ingredient> {
  const res = await ingredientsClient[':id'].$put({
    param: { id: String(id) },
    json: data,
  });
  await ensureOk(res, `Failed to update ingredient: ${res.status}`);
  return (await res.json()) as Ingredient;
}

export async function deleteIngredient(id: number): Promise<void> {
  const res = await ingredientsClient[':id'].$delete({
    param: { id: String(id) },
  });
  await ensureOk(res, `Failed to delete ingredient: ${res.status}`);
}
