import type { InferResponseType } from 'hono/client';
import { ensureOk, batchesClient } from './honoClient';
import { createBatchIngredientSchema, updateBatchIngredientSchema, type CreateBatchIngredient, type UpdateBatchIngredient } from '../schemas/batchIngredients';

export type BatchIngredientList = InferResponseType<typeof batchesClient[':batchId']['ingredients']['$get'], 200>;
export type BatchIngredient = BatchIngredientList[number];

export async function getBatchIngredients(batchId: number): Promise<BatchIngredient[]> {
  const res = await batchesClient[':batchId'].ingredients.$get({ param: { batchId: String(batchId) } });
  await ensureOk(res, `Failed to fetch batch ingredients: ${res.status}`);
  return (await res.json()) as BatchIngredient[];
}

export async function addBatchIngredient(batchId: number, payload: CreateBatchIngredient): Promise<BatchIngredient> {
  const body = createBatchIngredientSchema.parse(payload);
  const res = await batchesClient[':batchId'].ingredients.$post({
    param: { batchId: String(batchId) },
    json: body,
  });
  await ensureOk(res, `Failed to add batch ingredient: ${res.status}`);
  return (await res.json()) as BatchIngredient;
}

export async function updateBatchIngredient(batchId: number, batchIngredientId: number, payload: UpdateBatchIngredient): Promise<BatchIngredient> {
  const body = updateBatchIngredientSchema.parse(payload);
  const res = await batchesClient[':batchId'].ingredients[':id'].$put({
    param: { batchId: String(batchId), id: String(batchIngredientId) },
    json: body,
  });
  await ensureOk(res, `Failed to update batch ingredient: ${res.status}`);
  return (await res.json()) as BatchIngredient;
}

export async function deleteBatchIngredient(batchId: number, batchIngredientId: number): Promise<void> {
  const res = await batchesClient[':batchId'].ingredients[':id'].$delete({
    param: { batchId: String(batchId), id: String(batchIngredientId) },
  });
  await ensureOk(res, `Failed to delete batch ingredient: ${res.status}`);
}
