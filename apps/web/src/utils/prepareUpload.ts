// Storage rules (storage.rules) accept only image/* uploads under 5 MB. A file
// that breaks either rule fails with a permission error that says nothing
// useful, so check before uploading and shrink large photos instead.
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

// An error whose message is safe and useful to show the user as-is.
export class UploadError extends Error {}

// Longest edge for a shrunk photo. The resize extension's largest variant is
// 1080px, so this keeps plenty of detail.
const MAX_EDGE = 2560;

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image'))), 'image/jpeg', quality);
  });
}

// Returns a file that the storage rules will accept: the original when it
// already fits, otherwise a downscaled JPEG. Throws UploadError when the file
// isn't an image or can't be shrunk below the limit.
export async function prepareImageUpload(file: File): Promise<File> {
  // SVG is refused like storage.rules does: it can carry script.
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    throw new UploadError('Only photo files (JPEG, PNG, HEIC, WebP, GIF) can be uploaded.');
  }
  if (file.size < MAX_UPLOAD_BYTES) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new UploadError('This image is larger than 5 MB and couldn\'t be resized here. Please choose a smaller image.');
  }

  try {
    let scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    for (let attempt = 0; attempt < 5; attempt++) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) break;
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await toJpeg(canvas, 0.85);
      if (blob.size < MAX_UPLOAD_BYTES) {
        const name = file.name.replace(/\.[^/.]+$/, '') + '.jpg';
        return new File([blob], name, { type: 'image/jpeg', lastModified: Date.now() });
      }
      scale *= 0.7;
    }
  } finally {
    bitmap.close();
  }
  throw new UploadError('This image is larger than 5 MB and couldn\'t be made smaller. Please choose a smaller image.');
}

// The message to show for a failed upload.
export function uploadErrorMessage(error: unknown, fallback: string): string {
  return error instanceof UploadError ? error.message : fallback;
}
