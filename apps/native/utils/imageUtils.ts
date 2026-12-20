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
    // Keep download tokens on the exact original bucket. Emulator and external URLs
    // have no associated resize service and must never be rewritten to a hosted URL.
    const match = originalUrl.match(/^(https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/[a-z0-9.-]+\/o\/)([^?#]+)(\?[^#]*)?$/);
    if (!match) return originalUrl;
    const [, prefix, object, query = ''] = match;
    const parts = decodeURIComponent(object).split('/');
    if (parts[0] !== 'user_uploads' || parts.length < 3 ||
        parts.some(p => !p || p === '.' || p === '..')) return originalUrl;
    const [, uid, ...path] = parts;
    const base = path.join('/').replace(/\.[^/.]+$/, '');
    const resized = 'user_uploads/' + uid + '/resized/' + base + '_' + size + 'x' + size + '.webp';
    return prefix + encodeURIComponent(resized) + query;
  } catch {
    return originalUrl;
  }
}

export function isFirebaseStorageUrl(url: string): boolean {
  return getResizedUrl(url, 256) !== url;
}

/**
 * Checks if a compressed image is available by making a HEAD request
 * 
 * @param url - The compressed image URL to check
 * @returns Promise that resolves to true if the image is available
 */
export async function isCompressedImageAvailable(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch {
    return false;
  }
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