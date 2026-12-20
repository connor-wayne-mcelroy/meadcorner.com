// Helpers for URLs that clients store after uploading to Firebase Storage.
//
// Clients upload to `user_uploads/<uid>/...` and send the API the download URL
// from getDownloadURL():
//   https://firebasestorage.googleapis.com/v0/b/<bucket>/o/<url-encoded path>?alt=media&token=...
// Accepting only that shape keeps the server from fetching arbitrary hosts
// (label PDFs fetch labelUrl) and keeps one user from saving a URL that points
// at another user's files (the clients delete the object a photo URL names).

const FIREBASE_STORAGE_HOST = 'firebasestorage.googleapis.com';
const OBJECT_PATH_PATTERN = /^\/v0\/b\/([^/]+)\/o\/([^/]+)$/;

// The bucket the web and native clients upload to: FIREBASE_STORAGE_BUCKET
// when set, otherwise the project's default bucket (<project id>.firebasestorage.app,
// which is example-journal.firebasestorage.app in production). It must match the
// clients' VITE_/EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET.
export function uploadBucket(): string | null {
  // Accept the gs://bucket form the client SDKs also take.
  const configured = process.env.FIREBASE_STORAGE_BUCKET?.trim().replace(/^gs:\/\//, '').replace(/\/+$/, '');
  if (configured) return configured;
  if (process.env.FIREBASE_PROJECT_ID) return `${process.env.FIREBASE_PROJECT_ID}.firebasestorage.app`;
  return null;
}

type StorageObject = { bucket: string; path: string };

// The bucket and decoded object path of a Firebase Storage download URL, or
// null when the URL is anything else.
export function parseStorageUrl(url: string): StorageObject | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || parsed.host !== FIREBASE_STORAGE_HOST) return null;
  if (parsed.username || parsed.password) return null;
  // Download URLs serve the file's bytes; without alt=media Firebase returns
  // JSON metadata instead.
  if (parsed.searchParams.get('alt') !== 'media') return null;

  const match = parsed.pathname.match(OBJECT_PATH_PATTERN);
  if (!match) return null;
  let bucket: string;
  let path: string;
  try {
    bucket = decodeURIComponent(match[1]);
    path = decodeURIComponent(match[2]);
  } catch {
    return null;
  }
  // No traversal segments or empty segments in the object path.
  if (path.split('/').some((segment) => segment === '' || segment === '.' || segment === '..')) return null;
  return { bucket, path };
}

export function storageObjectPath(url: string): string | null {
  return parseStorageUrl(url)?.path ?? null;
}

export function isFirebaseStorageUrl(url: string): boolean {
  return storageObjectPath(url) !== null;
}

// True when the URL is a Firebase Storage download URL for a file in the app's
// upload bucket, under the given user's own upload folder. The bucket matters:
// the web client deletes a photo's object from the app's bucket by path alone.
export function isOwnUploadUrl(url: string, uid: string, bucket: string | null = uploadBucket()): boolean {
  if (!bucket) return false;
  const object = parseStorageUrl(url);
  return object !== null && object.bucket === bucket && object.path.startsWith(`user_uploads/${uid}/`);
}
