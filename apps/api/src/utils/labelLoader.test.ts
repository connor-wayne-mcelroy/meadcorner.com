import { afterEach, expect, it, vi } from 'vitest';
import { createLabelLoader } from './labelLoader.js';

const url = 'https://firebasestorage.googleapis.com/v0/b/test/o/user_uploads%2Fu%2Fa.png?alt=media';
afterEach(() => { vi.unstubAllGlobals(); });

it('rejects non-storage links before making requests', async () => {
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  await expect(createLabelLoader()('https://example.org/test')).rejects.toThrow('Invalid');
  expect(request).not.toHaveBeenCalled();
});

it('downloads repeated images once, without redirects and with a deadline', async () => {
  const request = vi.fn(async () => new Response('bytes'));
  vi.stubGlobal('fetch', request);
  const load = createLabelLoader();
  expect(await load(url)).toEqual(Buffer.from('bytes'));
  await load(url);
  expect(request).toHaveBeenCalledExactlyOnceWith(url, { redirect: 'error', signal: expect.any(AbortSignal) });
});

it('stops oversized streams even without a length header and remembers failures', async () => {
  const cancel = vi.fn();
  const request = vi.fn(async () => new Response(new ReadableStream({
    pull(controller) { controller.enqueue(new Uint8Array(1024 * 1024)); },
    cancel,
  })));
  vi.stubGlobal('fetch', request);
  const load = createLabelLoader();
  await expect(load(url)).rejects.toThrow('too large');
  await expect(load(url)).rejects.toThrow('too large');
  expect(cancel).toHaveBeenCalledOnce();
  expect(request).toHaveBeenCalledOnce();
});

it('shares the download cap across distinct labels in a job', async () => {
  const image = new Uint8Array(5 * 1024 * 1024);
  vi.stubGlobal('fetch', async () => new Response(image));
  const load = createLabelLoader();
  for (let i = 0; i < 6; i++) await load(url + '&id=' + i);
  await expect(load(url)).rejects.toThrow('too large');
});
