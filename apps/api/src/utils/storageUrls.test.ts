import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { isFirebaseStorageUrl, isOwnUploadUrl, storageObjectPath, uploadBucket } from './storageUrls.js';

const BUCKET = 'example-journal.firebasestorage.app';
const downloadUrl = (path: string) =>
  `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent(path)}?alt=media&token=abc`;

// Pin the upload bucket so a developer's FIREBASE_STORAGE_BUCKET can't change results.
beforeAll(() => {
  vi.stubEnv('FIREBASE_STORAGE_BUCKET', BUCKET);
});
afterAll(() => {
  vi.unstubAllEnvs();
});

describe('storageObjectPath', () => {
  it('decodes the object path of a download URL', () => {
    expect(storageObjectPath(downloadUrl('user_uploads/u1/labels/1-a.png'))).toBe('user_uploads/u1/labels/1-a.png');
  });

  it.each([
    ['another host', 'https://example.com/v0/b/x/o/user_uploads%2Fu1%2Fa.png'],
    ['an internal host', 'http://127.0.0.1:3000/v0/b/x/o/user_uploads%2Fu1%2Fa.png'],
    ['plain http', `http://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/user_uploads%2Fu1%2Fa.png`],
    ['a lookalike host', `https://firebasestorage.googleapis.com.evil.test/v0/b/${BUCKET}/o/a.png`],
    ['credentials in the URL', `https://u:p@firebasestorage.googleapis.com/v0/b/${BUCKET}/o/a.png`],
    ['a metadata URL (no alt=media)', `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/user_uploads%2Fu1%2Fa.png`],
    ['a non-object path', `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o`],
    ['a traversal segment', downloadUrl('user_uploads/u1/../u2/a.png')],
    ['malformed encoding', `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/%E0%A4%A`],
    ['not a URL', 'javascript:alert(1)'],
  ])('rejects %s', (_label, url) => {
    expect(storageObjectPath(url)).toBeNull();
    expect(isFirebaseStorageUrl(url)).toBe(false);
  });
});

describe('isOwnUploadUrl', () => {
  it('accepts files in the caller\'s upload folder, including subfolders', () => {
    expect(isOwnUploadUrl(downloadUrl('user_uploads/u1/1-photo.jpg'), 'u1')).toBe(true);
    expect(isOwnUploadUrl(downloadUrl('user_uploads/u1/labels/1-label.png'), 'u1')).toBe(true);
  });

  it('rejects another user\'s files', () => {
    expect(isOwnUploadUrl(downloadUrl('user_uploads/u2/1-photo.jpg'), 'u1')).toBe(false);
  });

  it('does not treat a uid prefix as a match', () => {
    expect(isOwnUploadUrl(downloadUrl('user_uploads/u10/1-photo.jpg'), 'u1')).toBe(false);
  });

  it('rejects the right path in another bucket', () => {
    const otherBucket = downloadUrl('user_uploads/u1/1-photo.jpg').replace(BUCKET, 'attacker-project.appspot.com');
    expect(isOwnUploadUrl(otherBucket, 'u1')).toBe(false);
  });

  it('falls back to the project\'s default bucket', () => {
    vi.stubEnv('FIREBASE_STORAGE_BUCKET', '');
    vi.stubEnv('FIREBASE_PROJECT_ID', 'example-journal');
    expect(uploadBucket()).toBe('example-journal.firebasestorage.app');
    vi.stubEnv('FIREBASE_PROJECT_ID', '');
    expect(uploadBucket()).toBeNull();
    expect(isOwnUploadUrl(downloadUrl('user_uploads/u1/1-photo.jpg'), 'u1')).toBe(false);
    vi.stubEnv('FIREBASE_STORAGE_BUCKET', BUCKET);
  });

  it('accepts a gs:// bucket setting', () => {
    vi.stubEnv('FIREBASE_STORAGE_BUCKET', `gs://${BUCKET}/`);
    expect(uploadBucket()).toBe(BUCKET);
    vi.stubEnv('FIREBASE_STORAGE_BUCKET', BUCKET);
  });

  it('uses the bucket it is given', () => {
    const url = downloadUrl('user_uploads/u1/1-photo.jpg');
    expect(isOwnUploadUrl(url, 'u1', 'other.appspot.com')).toBe(false);
  });

  it('rejects files outside user_uploads', () => {
    expect(isOwnUploadUrl(downloadUrl('public/u1/1-photo.jpg'), 'u1')).toBe(false);
  });
});
