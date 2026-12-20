import type { InferResponseType } from 'hono/client';
import { ensureOk, batchesClient } from './honoClient';
import { createBottlingSchema, updateBottlingSchema, type CreateBottling, type UpdateBottling } from '../schemas/bottlings';

export type BottlingList = InferResponseType<typeof batchesClient[':batchId']['bottlings']['$get'], 200>;
export type Bottling = BottlingList[number];

export async function getBottlings(batchId: number): Promise<Bottling[]> {
  const res = await batchesClient[':batchId'].bottlings.$get({ param: { batchId: String(batchId) } });
  await ensureOk(res, `Failed to fetch bottlings: ${res.status}`);
  return (await res.json()) as Bottling[];
}

export async function createBottling(batchId: number, payload: CreateBottling): Promise<Bottling> {
  const body = createBottlingSchema.parse(payload);
  const res = await batchesClient[':batchId'].bottlings.$post({
    param: { batchId: String(batchId) },
    json: body,
  });
  await ensureOk(res, `Failed to create bottling: ${res.status}`);
  return (await res.json()) as Bottling;
}

export async function updateBottling(batchId: number, id: number, payload: UpdateBottling): Promise<Bottling> {
  const body = updateBottlingSchema.parse(payload);
  const res = await batchesClient[':batchId'].bottlings[':id'].$put({
    param: { batchId: String(batchId), id: String(id) },
    json: body,
  });
  await ensureOk(res, `Failed to update bottling: ${res.status}`);
  return (await res.json()) as Bottling;
}

export async function deleteBottling(batchId: number, bottlingId: number): Promise<void> {
  const res = await batchesClient[':batchId'].bottlings[':id'].$delete({
    param: { batchId: String(batchId), id: String(bottlingId) },
  });
  await ensureOk(res, `Failed to delete bottling: ${res.status}`);
}
