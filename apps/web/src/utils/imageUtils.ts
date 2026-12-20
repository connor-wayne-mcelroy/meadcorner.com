/**
 * Utility functions for handling Firebase Storage image URLs and resized variants
 */

export type ImageSize = 256 | 1080;

/**
 * Converts a Firebase Storage URL to a resized variant URL
 * 
 * @param originalUrl - The original Firebase Storage URL
 * @param size - The desired size (256px or 1080px)
 * @returns The resized image URL, or the original URL if conversion fails
 * 
 * @example
 * ```typescript
 * const thumbnailUrl = getResizedUrl(photoUrl, 256);
 * const fullSizeUrl = getResizedUrl(photoUrl, 1080);
 * ```
 */
export function getResizedUrl(originalUrl: string, size: ImageSize): string {
  try {
    const url = new URL(originalUrl);
    if (url.hostname !== 'firebasestorage.googleapis.com') return originalUrl;

    // Pathname looks like: /v0/b/{bucket}/o/{encodedPath}
    const pathParts = url.pathname.split('/');
    const bIdx = pathParts.findIndex(p => p === 'b');
    const oIdx = pathParts.findIndex(p => p === 'o');
    if (bIdx === -1 || oIdx === -1 || oIdx + 1 >= pathParts.length) return originalUrl;

    const bucket = pathParts[bIdx + 1];
    const encodedObjectPath = pathParts.slice(oIdx + 1).join('/');
    const decodedObjectPath = decodeURIComponent(encodedObjectPath);

    const match = decodedObjectPath.match(/^user_uploads\/([^/]+)\/(.+)$/);
    if (!match) return originalUrl;
    const uid = match[1];
    const filename = match[2];

    const baseFilename = filename.replace(/\.[^.]+$/, '');
    const resizedFilename = `${baseFilename}_${size}x${size}.webp`;
    const resizedObjectPath = `user_uploads/${uid}/resized/${resizedFilename}`;

    const token = url.search || '';
    return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(resizedObjectPath)}${token}`;
  } catch {
    return originalUrl; // Fallback to original URL
  }
}


/**
 * Checks if a URL is a Firebase Storage URL
 * 
 * @param url - The URL to check
 * @returns True if the URL is from Firebase Storage
 */
export function isFirebaseStorageUrl(url: string): boolean {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname === 'firebasestorage.googleapis.com';
  } catch {
    return false;
  }
}

/**
 * Checks if a compressed image is available by making a HEAD request
 * 
 * @param url - The compressed image URL to check
 * @returns Promise that resolves to true if the image is available
 */
export async function isCompressedImageAvailable(url: string): Promise<boolean> {
  // Use Image probing to avoid CORS issues with HEAD requests
  return new Promise<boolean>((resolve) => {
    const img = new Image();
    const timeoutId = setTimeout(() => {
      cleanup();
      resolve(false);
    }, 3500);

    const cleanup = () => {
      clearTimeout(timeoutId);
      img.onload = null;
      img.onerror = null;
    };

    img.onload = () => {
      cleanup();
      resolve(true);
    };
    img.onerror = () => {
      cleanup();
      resolve(false);
    };

    // cache-busting to avoid CDN delay during the first seconds after upload
    const bust = url.includes('?') ? `&ts=${Date.now()}` : `?ts=${Date.now()}`;
    img.src = `${url}${bust}`;
  });
}

/**
 * Waits for compressed images to be available with retry logic
 * 
 * @param originalUrl - The original Firebase Storage URL
 * @param maxRetries - Maximum number of retry attempts (default: 3)
 * @param retryDelay - Delay between retries in milliseconds (default: 3000)
 * @returns Promise that resolves when compressed images are available
 */
export async function waitForCompressedImages(
  originalUrl: string,
  maxRetries: number = 3,
  retryDelay: number = 3000
): Promise<void> {
  if (!isFirebaseStorageUrl(originalUrl)) {
    return; // Not a Firebase Storage URL, no need to wait
  }

  const compressed256Url = getResizedUrl(originalUrl, 256);
  const compressed1080Url = getResizedUrl(originalUrl, 1080);
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const [is256Available, is1080Available] = await Promise.all([
      isCompressedImageAvailable(compressed256Url),
      isCompressedImageAvailable(compressed1080Url)
    ]);
    
    if (is256Available && is1080Available) {
      return; // Both compressed images are available
    }
    
    // Wait before next retry
    if (attempt < maxRetries - 1) {
      await new Promise(resolve => setTimeout(resolve, retryDelay));
    }
  }
  
  // If we get here, the compressed images weren't available after all retries
  // This is okay - we'll still proceed with the original URL
  console.warn('Compressed images not available after retries, proceeding with original URL');
}