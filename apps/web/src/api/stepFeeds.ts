import type { InferResponseType } from 'hono/client';
import { ensureOk, batchesClient } from './honoClient';
import { createStepFeedSchema, updateStepFeedSchema, type CreateStepFeed, type UpdateStepFeed } from '../schemas/stepFeeds';

export type StepFeedList = InferResponseType<typeof batchesClient[':batchId']['step-feeds']['$get'], 200>;
export type StepFeedRow = StepFeedList[number];

export async function getStepFeeds(batchId: number): Promise<StepFeedRow[]> {
  const res = await batchesClient[':batchId']['step-feeds'].$get({ param: { batchId: String(batchId) } });
  await ensureOk(res, `Failed to fetch step feeds: ${res.status}`);
  return (await res.json()) as StepFeedRow[];
}

export async function createStepFeed(batchId: number, payload: CreateStepFeed): Promise<StepFeedRow> {
  const body = createStepFeedSchema.parse(payload);
  const res = await batchesClient[':batchId']['step-feeds'].$post({
    param: { batchId: String(batchId) },
    json: body,
  });
  await ensureOk(res, `Failed to create step feed: ${res.status}`);
  return (await res.json()) as StepFeedRow;
}

export async function updateStepFeed(batchId: number, id: number, payload: UpdateStepFeed): Promise<StepFeedRow> {
  const body = updateStepFeedSchema.parse(payload);
  const res = await batchesClient[':batchId']['step-feeds'][':id'].$put({
    param: { batchId: String(batchId), id: String(id) },
    json: body,
  });
  await ensureOk(res, `Failed to update step feed: ${res.status}`);
  return (await res.json()) as StepFeedRow;
}

export async function deleteStepFeed(batchId: number, id: number): Promise<void> {
  const res = await batchesClient[':batchId']['step-feeds'][':id'].$delete({
    param: { batchId: String(batchId), id: String(id) },
  });
  await ensureOk(res, `Failed to delete step feed: ${res.status}`);
}
