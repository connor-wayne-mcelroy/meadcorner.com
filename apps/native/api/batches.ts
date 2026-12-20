import type { InferResponseType } from 'hono/client';
import { ensureOk, batchesClient, publicClient } from './honoClient';
import {
  createBatchSchema,
  duplicateBatchSchema,
  toggleCommunitySchema,
  togglePublicSchema,
  updateBatchSchema,
  type CreateMeadBatch,
  type DuplicateMeadBatch,
  type ToggleCommunity,
  type TogglePublic,
  type UpdateMeadBatch,
} from '../schemas/batch';
export type MeadBatchList = InferResponseType<typeof batchesClient.index.$get, 200>;
export type MeadBatch = MeadBatchList[number];
export type CommunityBatchList = InferResponseType<typeof batchesClient.community.$get, 200>;
export type CommunityBatch = CommunityBatchList[number];
export type PublicBatch = InferResponseType<typeof publicClient.batches[':id']['$get'], 200>;

export async function getBatches(): Promise<MeadBatchList> {
  const res = await batchesClient.index.$get();
  await ensureOk(res, `Failed to fetch batches: ${res.status}`);
  return (await res.json()) as MeadBatchList;
}

export async function createBatch(payload: CreateMeadBatch): Promise<MeadBatch> {
  const body = createBatchSchema.parse(payload);
  const res = await batchesClient.index.$post({ json: body });
  await ensureOk(res, `Failed to create batch: ${res.status}`);
  // Server POST returns raw insert without joined unit* fields. Cast preserves
  // pre-RPC behavior; those fields stay undefined until the list refetch.
  return (await res.json()) as unknown as MeadBatch;
}

export async function getBatch(id: number): Promise<MeadBatch> {
  const res = await batchesClient[':id'].$get({ param: { id: String(id) } });
  await ensureOk(res, `Failed to fetch batch: ${res.status}`);
  return (await res.json()) as unknown as MeadBatch;
}

export async function updateBatch(id: number, payload: UpdateMeadBatch): Promise<MeadBatch> {
  const body = updateBatchSchema.parse(payload);
  // Client updateBatchSchema types labelUrl as string|undefined; server accepts
  // string|null|undefined. Cast bridges the drift; fix by aligning schemas.
  const res = await batchesClient[':id'].$put({
    param: { id: String(id) },
    json: body as Parameters<typeof batchesClient[':id']['$put']>[0]['json'],
  });
  await ensureOk(res, `Failed to update batch: ${res.status}`);
  return (await res.json()) as unknown as MeadBatch;
}

export async function deleteBatch(id: number): Promise<void> {
  const res = await batchesClient[':id'].$delete({ param: { id: String(id) } });
  await ensureOk(res, `Failed to delete batch: ${res.status}`);
}

export async function duplicateBatch(batchId: number, payload?: DuplicateMeadBatch): Promise<MeadBatch> {
  const body = duplicateBatchSchema.parse(payload);
  const res = await batchesClient[':id'].duplicate.$post({
    param: { id: String(batchId) },
    json: body,
  });
  await ensureOk(res, `Failed to duplicate batch: ${res.status}`);
  return (await res.json()) as unknown as MeadBatch;
}

export async function toggleBatchPublicity(id: number, payload: TogglePublic): Promise<MeadBatch> {
  const body = togglePublicSchema.parse(payload);
  const res = await batchesClient[':id'].public.$patch({
    param: { id: String(id) },
    json: body,
  });
  await ensureOk(res, `Failed to toggle batch publicity: ${res.status}`);
  return (await res.json()) as unknown as MeadBatch;
}

export async function toggleBatchCommunity(id: number, payload: ToggleCommunity): Promise<MeadBatch> {
  const body = toggleCommunitySchema.parse(payload);
  const res = await batchesClient[':id'].community.$patch({
    param: { id: String(id) },
    json: body,
  });
  await ensureOk(res, `Failed to toggle batch community: ${res.status}`);
  return (await res.json()) as unknown as MeadBatch;
}

export async function getPublicBatch(id: string): Promise<PublicBatch> {
  const res = await publicClient.batches[':id'].$get({ param: { id } });
  await ensureOk(res, `Failed to fetch public batch: ${res.status}`);
  return (await res.json()) as unknown as PublicBatch;
}

export async function getRecipePdf(batchId: number): Promise<Blob> {
  const res = await batchesClient[':id']['recipe-pdf'].$get({
    param: { id: String(batchId) },
  });
  await ensureOk(res, `Failed to fetch recipe PDF: ${res.status}`);
  return res.blob();
}

export async function importPublicBatch(publicBatchId: string): Promise<MeadBatch> {
  const res = await batchesClient[':publicBatchId'].import.$post({
    param: { publicBatchId },
  });
  await ensureOk(res, `Failed to import public batch: ${res.status}`);
  return (await res.json()) as unknown as MeadBatch;
}

export async function recordPublicBatchView(publicBatchId: string): Promise<void> {
  await publicClient.batches[':id'].view.$post({ param: { id: publicBatchId } });
}

export async function getCommunityBatches(): Promise<CommunityBatchList> {
  const res = await batchesClient.community.$get();
  await ensureOk(res, `Failed to fetch community batches: ${res.status}`);
  return (await res.json()) as CommunityBatchList;
}
