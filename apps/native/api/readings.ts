import { readingPayload } from '@meadcorner/brewing/readings';
import type { InferResponseType } from 'hono/client';
import { ensureOk, batchesClient } from './honoClient';
import {
  createReadingSchema,
  updateReadingSchema,
  type CreateReading,
  type UpdateReading,
} from '../schemas/readings';

export type ReadingList = InferResponseType<
  (typeof batchesClient)[':batchId']['readings']['$get'],
  200
>;
export type Reading = ReadingList[number];

export async function getReadings(batchId: number): Promise<Reading[]> {
  const res = await batchesClient[':batchId'].readings.$get({
    param: { batchId: String(batchId) },
  });
  await ensureOk(res, `Failed to fetch readings: ${res.status}`);
  return (await res.json()) as Reading[];
}

export async function createReading(batchId: number, payload: CreateReading): Promise<Reading> {
  const body = createReadingSchema.parse(payload);
  const res = await batchesClient[':batchId'].readings.$post({
    param: { batchId: String(batchId) },
    // The API saves a new final reading and its completion together.
    json: readingPayload(body),
  });
  await ensureOk(res, `Failed to create reading: ${res.status}`);
  return (await res.json()) as Reading;
}

export async function updateReading(
  batchId: number,
  readingId: number,
  payload: UpdateReading
): Promise<Reading> {
  const body = updateReadingSchema.parse(payload);
  const res = await batchesClient[':batchId'].readings[':readingId'].$put({
    param: { batchId: String(batchId), readingId: String(readingId) },
    json: body,
  });
  await ensureOk(res, `Failed to update reading: ${res.status}`);
  return (await res.json()) as Reading;
}

export async function deleteReading(batchId: number, readingId: number): Promise<void> {
  const res = await batchesClient[':batchId'].readings[':readingId'].$delete({
    param: { batchId: String(batchId), readingId: String(readingId) },
  });
  await ensureOk(res, `Failed to delete reading: ${res.status}`);
}
