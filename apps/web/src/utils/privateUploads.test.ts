import { describe, it, expect, vi } from 'vitest';
import { uploadName, removeJournalFiles } from './privateUploads';
import { getResizedUrl } from './imageUtils';

const id = 'a'.repeat(32);
const bucket = 'photos.example.test';
const dir = 'user_uploads/alice/';
const original = dir + 'mc-' + id + '.jpg';
const download = (path = original) =>
  'https://firebasestorage.googleapis.com/v0/b/' + bucket + '/o/' +
    encodeURIComponent(path) + '?alt=media&token=synthetic';
const variant = (size: number) => dir + 'resized/mc-' + id + '_' + size + 'x' + size + '.webp';
function storage() {
  return {
    bucket,
    remove: vi.fn<(path: string) => Promise<void>>().mockResolvedValue(undefined),
    metadata: vi.fn<(path: string) => Promise<Record<string, string> | undefined>>()
      .mockResolvedValue({ mcPhotoId: id, resizedImage: 'true' }),
  };
}

describe('private uploads', () => {
  it('uses fresh random names and only known extensions', () => {
    const first = uploadName('image/jpeg');
    expect(first.id).toMatch(/^[a-f0-9]{32}$/);
    expect(first.name).toBe('mc-' + first.id + '.jpg');
    expect(uploadName('image/jpeg').id).not.toBe(first.id);
    expect(uploadName('image/private-name').name).toMatch(/^mc-[a-f0-9]{32}\.img$/);
  });

  it('removes only the original and the two marked copies used by the viewer', async () => {
    const store = storage();
    expect(await removeJournalFiles(download(), 'alice', store)).toBe(true);
    expect(store.remove.mock.calls).toEqual([[original], [variant(256)], [variant(1080)]]);
    for (const n of [256, 1080] as const) {
      expect(getResizedUrl(download(), n)).toBe(download(variant(n)));
    }
  });

  it('never touches storage for other owners, origins, buckets or folders', async () => {
    const store = storage();
    for (const url of [
      download().replace('alice', 'bob'), download().replace(bucket, 'other.test'),
      download().replace('https:', 'http:'), download().replace('googleapis.com', 'example.test'),
      download(dir + 'labels/foo.jpg'), download(dir + 'avatar/foo.png'),
      download(variant(256)), download(dir + '../bob/source.jpg'), download(dir + '..'),
      download().replace('alt=media', 'alt=json'), download(dir + 'bad').replace('bad', '%zz'),
    ]) expect(await removeJournalFiles(url, 'alice', store)).toBe(false);
    expect(store.remove).not.toHaveBeenCalled();
    expect(store.metadata).not.toHaveBeenCalled();
  });

  it('does not infer variants for older photos', async () => {
    const store = storage();
    const name = dir + '123-test.jpeg';
    expect(await removeJournalFiles(download(name), 'alice', store)).toBe(true);
    expect(store.remove.mock.calls).toEqual([[name]]);
    expect(store.metadata).not.toHaveBeenCalled();
  });

  it('preserves unmarked and mismatched copies and signals incomplete cleanup', async () => {
    const store = storage();
    store.metadata.mockResolvedValueOnce({ mcPhotoId: id })
      .mockResolvedValueOnce({ mcPhotoId: 'different', resizedImage: 'true' });
    expect(await removeJournalFiles(download(), 'alice', store)).toBe(false);
    expect(store.remove.mock.calls).toEqual([[original]]);
  });

  it('tolerates missing copies and reports denied access without exposing provider errors', async () => {
    const store = storage();
    const missing = { code: 'storage/object-not-found' };
    store.remove.mockRejectedValueOnce(missing);
    store.metadata.mockRejectedValueOnce(missing);
    expect(await removeJournalFiles(download(), 'alice', store)).toBe(true);
    expect(store.remove.mock.calls).toEqual([[original], [variant(1080)]]);
    store.remove.mockRejectedValueOnce(new Error('provider-private'));
    expect(await removeJournalFiles(download(), 'alice', store)).toBe(false);
    expect(store.metadata).toHaveBeenCalledTimes(2);
  });
});
