import type { InferResponseType } from 'hono/client';
import { ensureOk, batchesClient } from './honoClient';
import { createNutrientAdditionSchema, updateNutrientAdditionSchema, type CreateNutrientAddition, type UpdateNutrientAddition } from '../schemas/nutrientAdditions';

export type NutrientAdditionList = InferResponseType<typeof batchesClient[':batchId']['nutrient-additions']['$get'], 200>;
export type NutrientAddition = NutrientAdditionList[number];

export async function getNutrientAdditions(batchId: number): Promise<NutrientAddition[]> {
  const res = await batchesClient[':batchId']['nutrient-additions'].$get({ param: { batchId: String(batchId) } });
  await ensureOk(res, `Failed to fetch nutrient additions: ${res.status}`);
  return (await res.json()) as NutrientAddition[];
}

export async function addNutrientAddition(batchId: number, payload: CreateNutrientAddition): Promise<NutrientAddition> {
  const body = createNutrientAdditionSchema.parse(payload);
  const res = await batchesClient[':batchId']['nutrient-additions'].$post({
    param: { batchId: String(batchId) },
    json: body,
  });
  await ensureOk(res, `Failed to add nutrient addition: ${res.status}`);
  // Server POST returns the raw insert row without joined unitName/ingredientName.
  return (await res.json()) as unknown as NutrientAddition;
}

export async function updateNutrientAddition(
  batchId: number,
  additionId: number,
  payload: UpdateNutrientAddition
): Promise<NutrientAddition> {
  const body = updateNutrientAdditionSchema.parse(payload);
  const res = await batchesClient[':batchId']['nutrient-additions'][':id'].$put({
    param: { batchId: String(batchId), id: String(additionId) },
    json: body,
  });
  await ensureOk(res, `Failed to update nutrient addition: ${res.status}`);
  return (await res.json()) as NutrientAddition;
}

export async function deleteNutrientAddition(batchId: number, additionId: number): Promise<void> {
  const res = await batchesClient[':batchId']['nutrient-additions'][':id'].$delete({
    param: { batchId: String(batchId), id: String(additionId) },
  });
  await ensureOk(res, `Failed to delete nutrient addition: ${res.status}`);
}
