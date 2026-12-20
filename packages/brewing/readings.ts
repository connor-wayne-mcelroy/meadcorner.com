// A final reading created together with completion is linked by the server,
// so deleting it can undo only the completion that it created.
export function readingPayload<T extends { isFinal?: boolean }>(data: T) {
  return data.isFinal ? { ...data, completeBatch: true } : data;
}

// Editing a reading has a separate API contract. Only a transition to final
// can complete a batch, and an existing manual completion takes precedence.
export async function completeAfterEdit(
  batchId: number,
  reading: { date: string; isFinal?: boolean },
  wasFinal: boolean,
  getBatch: (id: number) => Promise<{ fermentationCompleted?: boolean }>,
  updateBatch: (
    id: number,
    data: { fermentationCompleted: true; fermentationCompletedAt: string }
  ) => Promise<unknown>
) {
  if (wasFinal || !reading.isFinal) return;
  const batch = await getBatch(batchId);
  if (!batch.fermentationCompleted)
    await updateBatch(batchId, {
      fermentationCompleted: true,
      fermentationCompletedAt: reading.date,
    });
}
