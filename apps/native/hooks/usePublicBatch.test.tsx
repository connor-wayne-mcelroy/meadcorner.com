import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor, act } from '@testing-library/react-native';
import { recordPublicBatchView } from '@/api/batches';
import { usePublicBatch, usePublicBatchVisit } from './usePublicBatch';
jest.mock('@/api/batches', () => ({
  getPublicBatch: async (id: string) => ({ id }),
  recordPublicBatchView: jest.fn(async () => {}),
}));
it('counts one visit per route even with multiple observers and likes', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
  const { rerender, unmount } = renderHook(
    (id: number) => {
      usePublicBatchVisit(id);
      usePublicBatch(id);
      return usePublicBatch(id).data;
    },
    {
      initialProps: 7,
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    }
  );
  await waitFor(() => expect(recordPublicBatchView).toHaveBeenCalledWith('7'));
  act(() => {
    client.setQueryData(['public-batch', 7], { id: '7', likeCount: 1 });
  });
  rerender(7);
  rerender(8);
  await waitFor(() => expect(recordPublicBatchView).toHaveBeenCalledWith('8'));
  expect(recordPublicBatchView).toHaveBeenCalledTimes(2);
  unmount();
  client.clear();
});
