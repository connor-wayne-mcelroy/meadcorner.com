import { api } from './client';
import { ensureOk, tagsClient } from './honoClient';
import {
  tagSchema,
  generateTagsSchema,
  assignTagSchema,
  resetTagSchema,
  updateRecipientInfoSchema,
  tagWithBatchSchema,
  generateTagsResponseSchema,
  tagSetSchema,
  getTagsQuerySchema,
  type Tag,
  type GenerateTagsRequest,
  type AssignTagRequest,
  type ResetTagRequest,
  type UpdateRecipientInfoRequest,
  type TagWithBatch,
  type GenerateTagsResponse,
  type TagSet,
  type GetTagsQuery,
} from '../schemas/tags';

function unwrapSuccess<T>(body: unknown, label: string): T {
  if (!body || typeof body !== 'object' || !('success' in body)) {
    throw new Error(`Malformed ${label} response`);
  }
  const envelope = body as { success: boolean; data?: T; error?: string };
  if (!envelope.success) {
    throw new Error(envelope.error || `Request failed: ${label}`);
  }
  if (envelope.data === undefined) {
    throw new Error(`Missing data in ${label} response`);
  }
  return envelope.data;
}

export async function getTagSets(): Promise<TagSet[]> {
  const res = await tagsClient.sets.$get();
  await ensureOk(res, `Failed to fetch tag sets: ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error('Unexpected tag sets response shape');
  return data.map((item) => tagSetSchema.parse(item));
}

// The /tags/generate server endpoint does not exist; kept on axios so callers
// continue to see the same 404 behavior. Dead code pending product decision.
export async function generateTags(payload: GenerateTagsRequest): Promise<GenerateTagsResponse> {
  const body = generateTagsSchema.parse(payload);
  const { data } = await api.post('/tags/generate', body);
  return generateTagsResponseSchema.parse(data.data);
}

export async function getTags(query: GetTagsQuery): Promise<TagWithBatch[]> {
  const params = getTagsQuerySchema.parse(query);
  const res = await tagsClient.index.$get({ query: params });
  await ensureOk(res, `Failed to fetch tags: ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error('Unexpected tags response shape');
  return data.map((item) => tagWithBatchSchema.parse(item));
}


export async function assignTag(payload: AssignTagRequest): Promise<Tag> {
  const body = assignTagSchema.parse(payload);
  const res = await tagsClient.assign.$post({ json: body });
  await ensureOk(res, `Failed to assign tag: ${res.status}`);
  const data = await res.json();
  return tagSchema.parse(unwrapSuccess<unknown>(data, 'assignTag'));
}

export async function resetTag(payload: ResetTagRequest): Promise<Tag> {
  const body = resetTagSchema.parse(payload);
  const res = await tagsClient.reset.$post({ json: body });
  await ensureOk(res, `Failed to reset tag: ${res.status}`);
  const data = await res.json();
  return tagSchema.parse(unwrapSuccess<unknown>(data, 'resetTag'));
}


export async function downloadTagsPDF(part?: number): Promise<Blob> {
  const res = await tagsClient.pdf.$get({ query: part ? { part: String(part) } : {} });
  await ensureOk(res, `Failed to fetch tags PDF: ${res.status}`);
  return res.blob();
}

export async function updateRecipientInfo(token: string, payload: UpdateRecipientInfoRequest): Promise<Tag> {
  const body = updateRecipientInfoSchema.parse(payload);
  const res = await tagsClient[':token'].recipient.$patch({
    param: { token },
    json: body,
  });
  await ensureOk(res, `Failed to update recipient info: ${res.status}`);
  const data = await res.json();
  return tagSchema.parse(unwrapSuccess<unknown>(data, 'updateRecipientInfo'));
}

export async function createTag(): Promise<Tag> {
  const res = await tagsClient.create.$post({ json: {} });
  await ensureOk(res, `Failed to create tag: ${res.status}`);
  const data = await res.json();
  return tagSchema.parse(unwrapSuccess<unknown>(data, 'createTag'));
}
