import { ensureOk, batchesClient } from './honoClient';

export interface PrintLabelItem {
  batchId: number;
  count: number;
}

export async function printLabels(items: PrintLabelItem[]): Promise<Blob> {
  const res = await batchesClient['labels-pdf'].$post({ json: items });
  await ensureOk(res, `Failed to print labels: ${res.status}`);
  return res.blob();
}
