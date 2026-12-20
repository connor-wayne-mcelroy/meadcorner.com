import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, storage } from '../firebaseConfig';

// Storage rules (storage.rules) accept only image/* uploads under 5 MB, and a
// rejected upload fails with an unhelpful permission error. The app has no
// image resizer, so an oversized image is refused up front with a message
// that names the limit.
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

// An error whose message is safe and useful to show the user as-is.
export class UploadError extends Error {}

// The message to show for a failed upload.
export function uploadErrorMessage(error: unknown, fallback: string): string {
  return error instanceof UploadError ? error.message : fallback;
}


export async function uploadImageToFirebase(localUri: string, fileName?: string, subfolder?: string): Promise<string> {
  // Get the current user
  const user = auth.currentUser;
  if (!user) {
    throw new Error('User not authenticated');
  }

  // Generate a unique filename if not provided
  const uniqueFileName = fileName || `${Date.now()}-${Math.random().toString(36).substring(2)}.jpg`;

  // Create the storage reference with optional subfolder
  const path = subfolder
    ? `user_uploads/${user.uid}/${subfolder}/${uniqueFileName}`
    : `user_uploads/${user.uid}/${uniqueFileName}`;
  const storageRef = ref(storage, path);

  // Convert local URI to blob
  const response = await fetch(localUri);
  const blob = await response.blob();

  if (blob.size >= MAX_UPLOAD_BYTES) {
    const mb = (blob.size / (1024 * 1024)).toFixed(1);
    throw new UploadError(`This image is ${mb} MB. Images must be under 5 MB: try cropping it or choosing a smaller one.`);
  }

  // Some native pickers omit the type for a photo. Never relabel a known non-image.
  const contentType = blob.type || 'image/jpeg';
  if (!blob.size || !/^image\/(?!svg)[a-z0-9.+-]+$/i.test(contentType)) {
    throw new UploadError('Choose a non-empty raster photo.');
  }
  const uploadResult = await uploadBytes(storageRef, blob, { contentType });

  // Get the download URL
  const downloadURL = await getDownloadURL(uploadResult.ref);

  return downloadURL;
}
