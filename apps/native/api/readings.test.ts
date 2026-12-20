import { createReading } from './readings';
import { batchesClient } from './honoClient';
jest.mock('./honoClient', () => ({
  ensureOk: jest.fn(),
  batchesClient: { ':batchId': { readings: { $post: jest.fn() } } },
}));
it.each([true, false])(
  'submits batch completion together with final readings only (final=%s)',
  async (isFinal) => {
    const post = batchesClient[':batchId'].readings.$post as jest.Mock;
    post.mockResolvedValue({ json: async () => ({}) });
    const payload = { date: '2026-01-01T00:00:00Z', specificGravity: 1.01, isFinal };
    await createReading(7, payload);
    expect(post).toHaveBeenLastCalledWith({
      param: { batchId: '7' },
      json: isFinal ? { ...payload, completeBatch: true } : payload,
    });
  }
);
