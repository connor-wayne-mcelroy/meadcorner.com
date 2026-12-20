import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';

export interface SharePdfBlobOptions {
  blob: Blob;
  filename: string;
  dialogTitle: string;
  onError?: (error: unknown) => void;
}

/**
 * Converts a PDF blob to a file and shares it using the device's sharing capabilities.
 * 
 * @param options - Configuration options for sharing the PDF
 * @param options.blob - The PDF blob to share
 * @param options.filename - The filename to save the PDF as (e.g., 'recipe.pdf')
 * @param options.dialogTitle - The title to show in the share dialog
 * @param options.onError - Optional error handler callback. If not provided, uses Alert.alert
 * @returns Promise that resolves when the file is shared
 */
export async function sharePdfBlob({
  blob,
  filename,
  dialogTitle,
  onError,
}: SharePdfBlobOptions): Promise<void> {
  const handleError = (error: unknown, message: string) => {
    if (onError) {
      onError(error instanceof Error ? error : new Error(message));
    } else {
      Alert.alert('Error', message);
    }
  };

  try {
    // Convert blob to base64
    const reader = new FileReader();
    
    return new Promise((resolve, reject) => {
      reader.onload = async () => {
        try {
          const base64Data = reader.result as string;
          const base64Content = base64Data.split(',')[1]; // Remove data URL prefix

          // Save to file system
          const file = new File(Paths.cache, filename);
          file.create({ overwrite: true });
          file.write(base64Content, { encoding: 'base64' });
          const fileUri = file.uri;

          // Share the file
          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(fileUri, {
              mimeType: 'application/pdf',
              dialogTitle,
            });
            resolve();
          } else {
            const errorMessage = 'Sharing is not available on this device.';
            if (onError) {
              onError(new Error(errorMessage));
            } else {
              Alert.alert('Sharing not available', errorMessage);
            }
            resolve(); // Resolve even if sharing isn't available
          }
        } catch (error) {
          console.error('Error processing PDF:', error);
          handleError(error, 'Failed to process PDF. Please try again.');
          reject(error);
        }
      };

      reader.onerror = () => {
        const error = new Error('Failed to process PDF data.');
        handleError(error, error.message);
        reject(error);
      };

      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error('Error processing PDF:', error);
    handleError(error, 'Failed to process PDF. Please try again.');
    throw error;
  }
}

