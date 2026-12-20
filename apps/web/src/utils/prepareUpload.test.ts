import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAX_UPLOAD_BYTES, UploadError, prepareImageUpload, uploadErrorMessage } from './prepareUpload';

function fileOf(size: number, type: string, name = 'photo.png') {
  return new File([new Uint8Array(size)], name, { type });
}

describe('prepareImageUpload', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('passes a small image through untouched', async () => {
    const file = fileOf(1000, 'image/png');
    expect(await prepareImageUpload(file)).toBe(file);
  });

  it('rejects files that are not images', async () => {
    await expect(prepareImageUpload(fileOf(10, 'application/pdf', 'a.pdf'))).rejects.toThrow('Only photo files');
  });

  it('rejects SVG, which storage.rules refuses', async () => {
    await expect(prepareImageUpload(fileOf(10, 'image/svg+xml', 'a.svg'))).rejects.toThrow('Only photo files');
  });

  it('names the limit when a large image cannot be decoded', async () => {
    vi.stubGlobal('createImageBitmap', () => Promise.reject(new Error('unsupported')));
    const err = await prepareImageUpload(fileOf(MAX_UPLOAD_BYTES, 'image/heic', 'a.heic')).catch((e) => e);
    expect(err).toBeInstanceOf(UploadError);
    expect(err.message).toContain('5 MB');
  });

  it('shows UploadError messages and hides others', () => {
    expect(uploadErrorMessage(new UploadError('Too big'), 'fallback')).toBe('Too big');
    expect(uploadErrorMessage(new Error('storage/unauthorized'), 'fallback')).toBe('fallback');
  });
});
