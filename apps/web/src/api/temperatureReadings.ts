import type { InferResponseType } from 'hono/client';
import { ensureOk, batchesClient } from './honoClient';
import {
  createTemperatureReadingSchema,
  updateTemperatureReadingSchema,
  type CreateTemperatureReading,
  type UpdateTemperatureReading,
} from '../schemas/temperatureReadings';

export type TemperatureReadingList = InferResponseType<typeof batchesClient[':batchId']['temperature-readings']['$get'], 200>;
export type TemperatureReading = TemperatureReadingList[number];

export async function getTemperatureReadings(batchId: number): Promise<TemperatureReading[]> {
  const res = await batchesClient[':batchId']['temperature-readings'].$get({ param: { batchId: String(batchId) } });
  await ensureOk(res, `Failed to fetch temperature readings: ${res.status}`);
  return (await res.json()) as TemperatureReading[];
}

export async function createTemperatureReading(
  batchId: number,
  payload: CreateTemperatureReading
): Promise<TemperatureReading> {
  const body = createTemperatureReadingSchema.parse(payload);
  const res = await batchesClient[':batchId']['temperature-readings'].$post({
    param: { batchId: String(batchId) },
    json: body,
  });
  await ensureOk(res, `Failed to create temperature reading: ${res.status}`);
  return (await res.json()) as TemperatureReading;
}

export async function updateTemperatureReading(
  batchId: number,
  readingId: number,
  payload: UpdateTemperatureReading
): Promise<TemperatureReading> {
  const body = updateTemperatureReadingSchema.parse(payload);
  const res = await batchesClient[':batchId']['temperature-readings'][':id'].$put({
    param: { batchId: String(batchId), id: String(readingId) },
    json: body,
  });
  await ensureOk(res, `Failed to update temperature reading: ${res.status}`);
  return (await res.json()) as TemperatureReading;
}

export async function deleteTemperatureReading(batchId: number, readingId: number): Promise<void> {
  const res = await batchesClient[':batchId']['temperature-readings'][':id'].$delete({
    param: { batchId: String(batchId), id: String(readingId) },
  });
  await ensureOk(res, `Failed to delete temperature reading: ${res.status}`);
}
