import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { recordPublicBatchView } from '../api/batches';
import { usePublicBatch } from './usePublicBatch';
vi.mock('../api/batches', () => ({
  getPublicBatch: async (id: string) => ({ id }),
  recordPublicBatchView: vi.fn(async () => {}),
}));
it('records a visit once across refreshes and string and numeric route IDs', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  const { rerender, unmount } = renderHook((id: string | number) => usePublicBatch(id), {
    initialProps: 7 as string | number,
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  await waitFor(() => expect(recordPublicBatchView).toHaveBeenCalledWith('7'));
  act(() => {
    client.setQueryData(['public-batch', '7'], { likeCount: 3 });
  });
  rerender('7');
  rerender(9);
  await waitFor(() => expect(recordPublicBatchView).toHaveBeenCalledWith('9'));
  expect(recordPublicBatchView).toHaveBeenCalledTimes(2);
  unmount();
  client.clear();
});
