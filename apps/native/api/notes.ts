import type { InferResponseType } from 'hono/client';
import { ensureOk, batchesClient } from './honoClient';
import { createNoteSchema, updateNoteSchema, type CreateNote, type UpdateNote } from '../schemas/notes';

export type NoteList = InferResponseType<typeof batchesClient[':batchId']['notes']['$get'], 200>;
export type Note = NoteList[number];

export async function getNotes(batchId: number): Promise<Note[]> {
  const res = await batchesClient[':batchId'].notes.$get({ param: { batchId: String(batchId) } });
  await ensureOk(res, `Failed to fetch notes: ${res.status}`);
  return (await res.json()) as Note[];
}

export async function createNote(batchId: number, payload: CreateNote): Promise<Note> {
  const body = createNoteSchema.parse(payload);
  const res = await batchesClient[':batchId'].notes.$post({
    param: { batchId: String(batchId) },
    json: body,
  });
  await ensureOk(res, `Failed to create note: ${res.status}`);
  return (await res.json()) as Note;
}

export async function updateNote(batchId: number, id: number, payload: UpdateNote): Promise<Note> {
  const body = updateNoteSchema.parse(payload);
  const res = await batchesClient[':batchId'].notes[':id'].$put({
    param: { batchId: String(batchId), id: String(id) },
    json: body,
  });
  await ensureOk(res, `Failed to update note: ${res.status}`);
  return (await res.json()) as Note;
}

export async function deleteNote(batchId: number, id: number): Promise<void> {
  const res = await batchesClient[':batchId'].notes[':id'].$delete({
    param: { batchId: String(batchId), id: String(id) },
  });
  await ensureOk(res, `Failed to delete note: ${res.status}`);
}
