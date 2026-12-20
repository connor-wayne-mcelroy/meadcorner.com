import type { InferResponseType } from 'hono/client';
import { ensureOk, batchesClient } from './honoClient';
import { createPhotoSchema, updatePhotoSchema, type CreatePhoto, type UpdatePhoto } from '../schemas/photos';

export type { CreatePhoto, UpdatePhoto };
export type PhotoList = InferResponseType<typeof batchesClient[':batchId']['photos']['$get'], 200>;
export type Photo = PhotoList[number];

export async function getPhotos(batchId: number): Promise<PhotoList> {
  const res = await batchesClient[':batchId'].photos.$get({ param: { batchId: String(batchId) } });
  await ensureOk(res, `Failed to fetch photos: ${res.status}`);
  return (await res.json()) as PhotoList;
}

export async function createPhoto(batchId: number, payload: CreatePhoto): Promise<Photo> {
  const body = createPhotoSchema.parse(payload);
  const res = await batchesClient[':batchId'].photos.$post({
    param: { batchId: String(batchId) },
    json: body,
  });
  await ensureOk(res, `Failed to create photo: ${res.status}`);
  return (await res.json()) as Photo;
}

export async function updatePhoto(batchId: number, photoId: number, payload: UpdatePhoto): Promise<Photo> {
  const body = updatePhotoSchema.parse(payload);
  const res = await batchesClient[':batchId'].photos[':photoId'].$patch({
    param: { batchId: String(batchId), photoId: String(photoId) },
    json: body,
  });
  await ensureOk(res, `Failed to update photo: ${res.status}`);
  return (await res.json()) as Photo;
}

export async function deletePhoto(batchId: number, photoId: number): Promise<void> {
  const res = await batchesClient[':batchId'].photos[':photoId'].$delete({
    param: { batchId: String(batchId), photoId: String(photoId) },
  });
  await ensureOk(res, `Failed to delete photo: ${res.status}`);
}
