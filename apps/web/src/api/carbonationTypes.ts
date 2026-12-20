import type { InferResponseType } from 'hono/client';
import { ensureOk, carbonationTypesClient } from './honoClient';

export type CarbonationType = InferResponseType<typeof carbonationTypesClient.index.$get, 200>[number];

export async function getCarbonationTypes(): Promise<CarbonationType[]> {
  const res = await carbonationTypesClient.index.$get();
  await ensureOk(res, `Failed to fetch carbonation types: ${res.status}`);
  return res.json();
}
