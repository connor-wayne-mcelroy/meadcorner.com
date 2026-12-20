import { getBatch, updateBatch } from '@/api/batches';
import { completeBatchAfterReadingEdit } from './readingUtils';
jest.mock('@/api/batches', () => ({ getBatch: jest.fn(), updateBatch: jest.fn() }));
const date = '2026-12-18T18:00:00Z';
beforeEach(() => {
  jest.clearAllMocks();
});
it('preserves a manual completion when marking an older reading final', async () => {
  (getBatch as jest.Mock).mockResolvedValue({ fermentationCompleted: true });
  await completeBatchAfterReadingEdit(7, { date, isFinal: true }, false);
  expect(updateBatch).not.toHaveBeenCalled();
});
it('uses the saved reading date for a fermenting batch', async () => {
  (getBatch as jest.Mock).mockResolvedValue({ fermentationCompleted: false });
  await completeBatchAfterReadingEdit(7, { date, isFinal: true }, false);
  expect(updateBatch).toHaveBeenCalledWith(7, {
    fermentationCompleted: true,
    fermentationCompletedAt: date,
  });
});

it('does not update completion when editing an already final reading', async () => {
  await completeBatchAfterReadingEdit(7, { date, isFinal: true }, true);
  expect(getBatch).not.toHaveBeenCalled();
});
