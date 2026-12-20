import { ensureOk, batchesClient } from './honoClient';

export interface LikeResponse {
  likeCount: number;
  viewerHasLiked: boolean;
}

export async function likeBatch(batchId: number): Promise<LikeResponse> {
  const res = await batchesClient[':batchId'].like.$post({ param: { batchId: String(batchId) } });
  await ensureOk(res, `Failed to like batch: ${res.status}`);
  return (await res.json()) as LikeResponse;
}

export async function unlikeBatch(batchId: number): Promise<LikeResponse> {
  const res = await batchesClient[':batchId'].like.$delete({ param: { batchId: String(batchId) } });
  await ensureOk(res, `Failed to unlike batch: ${res.status}`);
  return (await res.json()) as LikeResponse;
}
