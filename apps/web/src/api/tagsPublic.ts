import { ensureOk, publicTagsClient } from './honoClient';
import {
  getTagByTokenSchema,
  publicTagResponseSchema,
  publicReviewResponseSchema,
  type GetTagByTokenRequest,
  type PublicTagResponse,
  type PublicReviewResponse,
} from '../schemas/tags';

export async function getTagByTokenPublic(payload: GetTagByTokenRequest): Promise<PublicTagResponse> {
  const params = getTagByTokenSchema.parse(payload);
  const res = await publicTagsClient[':token'].$get({ param: { token: params.token } });
  await ensureOk(res, `Failed to fetch public tag: ${res.status}`);
  const data = await res.json();
  return publicTagResponseSchema.parse(data);
}

export async function createReviewPublic(payload: { token: string; reviewText: string }): Promise<PublicReviewResponse> {
  const res = await publicTagsClient[':token'].review.$post({
    param: { token: payload.token },
    json: { reviewText: payload.reviewText },
  });
  await ensureOk(res, `Failed to create public review: ${res.status}`);
  const data = await res.json();
  return publicReviewResponseSchema.parse(data);
}
