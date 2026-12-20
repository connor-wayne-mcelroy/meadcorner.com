// Never include a local filename in a shared download URL.
export function uploadName(type: string) {
  const ext = new Map([
    ['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp'],
    ['image/gif', 'gif'], ['image/heic', 'heic'], ['image/heif', 'heif'],
    ['image/avif', 'avif'], ['image/bmp', 'bmp'], ['image/tiff', 'tiff'],
  ]).get(type.toLowerCase()) ?? 'img';
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  return { id, name: 'mc-' + id + '.' + ext };
}

interface PhotoStore {
  bucket: string;
  metadata(path: string): Promise<Record<string, string> | undefined>;
  remove(path: string): Promise<void>;
}

function missing(error: unknown) {
  return (error as { code?: unknown } | null)?.code === 'storage/object-not-found';
}

// Run only after the API has authorized and deleted the journal entry.
// Limit client cleanup to that user's direct photo folder in this project's bucket.
export async function removeJournalFiles(raw: string, uid: string, store: PhotoStore) {
  if (!uid || uid.includes('/') || !store.bucket) return false;
  try {
    const url = new URL(raw);
    const prefix = '/v0/b/' + store.bucket + '/o/';
    if (url.origin !== 'https://firebasestorage.googleapis.com' || url.username || url.password ||
        !url.pathname.startsWith(prefix) || url.searchParams.get('alt') !== 'media') return false;
    const path = decodeURIComponent(url.pathname.slice(prefix.length));
    const folder = 'user_uploads/' + uid + '/';
    const filename = path.slice(folder.length);
    if (!path.startsWith(folder) || !filename || filename.includes('/') ||
        filename === '.' || filename === '..' || filename.includes('\\')) return false;

    try {
      await store.remove(path);
    } catch (error) {
      if (!missing(error)) return false;
    }

    // Older paths have no reliable link to resized objects. Don't infer ownership
    // from a shared filename stem. Only clean up matching, marked web uploads.
    const id = /^mc-([a-f0-9]{32})\.[a-z]+$/.exec(filename)?.[1];
    if (!id) return true;
    const results = await Promise.all([256, 1080].map(async size => {
      const copy = folder + 'resized/mc-' + id + '_' + size + 'x' + size + '.webp';
      try {
        const metadata = await store.metadata(copy);
        if (metadata?.mcPhotoId !== id || metadata.resizedImage !== 'true') return false;
        await store.remove(copy);
        return true;
      } catch (error) {
        return missing(error);
      }
    }));
    return results.every(Boolean);
  } catch {
    return false;
  }
}
