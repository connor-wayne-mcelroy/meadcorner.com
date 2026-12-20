import { getBatch, updateBatch } from '@/api/batches';

import { completeAfterEdit } from '@meadcorner/brewing/readings';
export function completeBatchAfterReadingEdit(
  batchId: number,
  reading: { date: string; isFinal?: boolean },
  wasFinal: boolean
) {
  return completeAfterEdit(batchId, reading, wasFinal, getBatch, updateBatch);
}
