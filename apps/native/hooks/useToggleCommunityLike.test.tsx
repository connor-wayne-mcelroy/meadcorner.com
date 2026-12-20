import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor, act } from '@testing-library/react-native';
import { likeBatch } from '@/api/likes';
import { useToggleCommunityLike } from './useToggleCommunityLike';
jest.mock('@/api/likes', () => ({ likeBatch: jest.fn() }));
jest.mock('./useErrorHandler', () => ({ useErrorHandler: () => jest.fn() }));
it('rolls back only failed like fields, preserving other changes', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
  const key = ['community-batches'];
  const first = { id: 1, viewerHasLiked: false, likeCount: 0 };
  const second = { ...first, id: 2 };
  client.setQueryData(key, [first, second]);
  let fail!: (error: Error) => void;
  (likeBatch as jest.Mock).mockImplementation(
    () =>
      new Promise((_, reject) => {
        fail = reject;
      })
  );
  const { result, unmount } = renderHook(() => useToggleCommunityLike(1), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  act(() => result.current.toggleLike(true));
  await waitFor(() => expect(fail).toBeDefined());
  const liked = { viewerHasLiked: true, likeCount: 1 };
  expect(client.getQueryData(key)).toEqual([{ ...first, ...liked }, second]);
  client.setQueryData(key, [
    { ...first, ...liked, name: 'Updated' },
    { ...second, ...liked },
  ]);
  fail(new Error('Failed'));
  await waitFor(() =>
    expect(client.getQueryData(key)).toEqual([
      { ...first, name: 'Updated' },
      { ...second, ...liked },
    ])
  );
  unmount();
  client.clear();
});
