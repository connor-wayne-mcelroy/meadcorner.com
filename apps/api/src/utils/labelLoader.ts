import { isFirebaseStorageUrl } from './storageUrls.js';

const MB = 1024 * 1024;

// One loader per PDF. The route checks bucket and ownership before rendering.
export function createLabelLoader() {
  const cache = new Map<string, Promise<Buffer>>();
  const deadline = AbortSignal.timeout(30_000);
  let remaining = 32 * MB;

  async function download(url: string): Promise<Buffer> {
    if (!isFirebaseStorageUrl(url)) throw new Error('Invalid label URL');
    deadline.throwIfAborted();
    if (remaining <= 0) throw new Error('Label download budget exhausted');
    const response = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.any([deadline, AbortSignal.timeout(8000)]),
    });
    const reader = response.body?.getReader();
    if (!reader) throw new Error('Missing label image');

    // Count actual bytes even when Content-Length is missing or compressed.
    const chunks: Buffer[] = [];
    let size = 0;
    try {
      if (!response.ok) throw new Error('Label download failed');
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        remaining -= value.byteLength;
        if (size > 5 * MB || remaining < 0) throw new Error('Label download too large');
        chunks.push(Buffer.from(value));
      }
      return Buffer.concat(chunks, size);
    } finally {
      await reader.cancel().catch(() => {});
    }
  }

  return (url: string) => {
    // Cache failures too so repeated labels cannot trigger repeated retries.
    if (!cache.has(url)) cache.set(url, download(url));
    return cache.get(url)!;
  };
}
