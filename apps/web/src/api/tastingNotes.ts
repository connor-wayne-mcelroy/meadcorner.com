import type { InferResponseType } from 'hono/client';
import { ensureOk, batchesClient } from './honoClient';
import { createTastingNoteSchema, updateTastingNoteSchema, type CreateTastingNote, type UpdateTastingNote } from '../schemas/tastingNotes';

export type TastingNoteList = InferResponseType<typeof batchesClient[':batchId']['tasting-notes']['$get'], 200>;
export type TastingNote = TastingNoteList[number];

export async function getTastingNotes(batchId: number): Promise<TastingNote[]> {
  const res = await batchesClient[':batchId']['tasting-notes'].$get({ param: { batchId: String(batchId) } });
  await ensureOk(res, `Failed to fetch tasting notes: ${res.status}`);
  return (await res.json()) as TastingNote[];
}

export async function createTastingNote(batchId: number, payload: CreateTastingNote): Promise<TastingNote> {
  const body = createTastingNoteSchema.parse(payload);
  const res = await batchesClient[':batchId']['tasting-notes'].$post({
    param: { batchId: String(batchId) },
    json: body,
  });
  await ensureOk(res, `Failed to create tasting note: ${res.status}`);
  return (await res.json()) as TastingNote;
}

export async function updateTastingNote(batchId: number, id: number, payload: UpdateTastingNote): Promise<TastingNote> {
  const body = updateTastingNoteSchema.parse(payload);
  const res = await batchesClient[':batchId']['tasting-notes'][':id'].$put({
    param: { batchId: String(batchId), id: String(id) },
    json: body,
  });
  await ensureOk(res, `Failed to update tasting note: ${res.status}`);
  return (await res.json()) as TastingNote;
}

export async function deleteTastingNote(batchId: number, id: number): Promise<void> {
  const res = await batchesClient[':batchId']['tasting-notes'][':id'].$delete({
    param: { batchId: String(batchId), id: String(id) },
  });
  await ensureOk(res, `Failed to delete tasting note: ${res.status}`);
}
