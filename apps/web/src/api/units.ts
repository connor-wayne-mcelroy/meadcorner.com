import type { InferResponseType } from 'hono/client';
import { ensureOk, unitsClient } from './honoClient';

export type Unit = InferResponseType<typeof unitsClient.index.$get, 200>[number];

export async function getUnits(): Promise<Unit[]> {
  const res = await unitsClient.index.$get();
  await ensureOk(res, `Failed to fetch units: ${res.status}`);
  return res.json();
}
