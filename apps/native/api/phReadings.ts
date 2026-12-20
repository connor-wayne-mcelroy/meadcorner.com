import type { InferResponseType } from 'hono/client';
import { ensureOk, batchesClient } from './honoClient';
import { createPhReadingSchema, updatePhReadingSchema, type CreatePhReading, type UpdatePhReading } from '../schemas/phReadings';

export type PhReadingList = InferResponseType<typeof batchesClient[':batchId']['ph-readings']['$get'], 200>;
export type PhReading = PhReadingList[number];

export async function getPhReadings(batchId: number): Promise<PhReading[]> {
  const res = await batchesClient[':batchId']['ph-readings'].$get({ param: { batchId: String(batchId) } });
  await ensureOk(res, `Failed to fetch pH readings: ${res.status}`);
  return (await res.json()) as PhReading[];
}

export async function createPhReading(batchId: number, payload: CreatePhReading): Promise<PhReading> {
  const body = createPhReadingSchema.parse(payload);
  const res = await batchesClient[':batchId']['ph-readings'].$post({
    param: { batchId: String(batchId) },
    json: body,
  });
  await ensureOk(res, `Failed to create pH reading: ${res.status}`);
  return (await res.json()) as PhReading;
}

export async function updatePhReading(batchId: number, phReadingId: number, payload: UpdatePhReading): Promise<PhReading> {
  const body = updatePhReadingSchema.parse(payload);
  const res = await batchesClient[':batchId']['ph-readings'][':id'].$put({
    param: { batchId: String(batchId), id: String(phReadingId) },
    json: body,
  });
  await ensureOk(res, `Failed to update pH reading: ${res.status}`);
  return (await res.json()) as PhReading;
}

export async function deletePhReading(batchId: number, phReadingId: number): Promise<void> {
  const res = await batchesClient[':batchId']['ph-readings'][':id'].$delete({
    param: { batchId: String(batchId), id: String(phReadingId) },
  });
  await ensureOk(res, `Failed to delete pH reading: ${res.status}`);
}
