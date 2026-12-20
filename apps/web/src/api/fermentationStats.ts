import type { InferResponseType } from 'hono/client';
import { ensureOk, batchesClient } from './honoClient';

export type FermentationStats = InferResponseType<
  typeof batchesClient[':batchId']['fermentation-stats']['$get'],
  200
>;

export async function getFermentationStats(batchId: number): Promise<FermentationStats> {
  const res = await batchesClient[':batchId']['fermentation-stats'].$get({
    param: { batchId: String(batchId) },
  });
  await ensureOk(res, `Failed to fetch fermentation stats: ${res.status}`);
  return (await res.json()) as FermentationStats;
}
