import { useState } from 'react';
import { Alert, Platform } from 'react-native';
import { printLabels, type PrintLabelItem } from '../../api/labels';
import { sharePdfBlob } from '../../utils/pdfUtils';

export function usePrintLabels() {
  const [isPrinting, setIsPrinting] = useState(false);

  const handlePrintLabels = async (items: PrintLabelItem[]) => {
    setIsPrinting(true);
    try {
      // Get the blob from the API. Show its message (e.g. which labels need
      // re-uploading); sharePdfBlob alerts on its own failures.
      let blob: Blob;
      try {
        blob = await printLabels(items);
      } catch (error) {
        const message =
          error instanceof Error && error.message ? error.message : 'Failed to generate labels. Please try again.';
        // Alert.alert does nothing on React Native Web.
        if (Platform.OS === 'web') {
          window.alert(message);
        } else {
          Alert.alert('Could Not Print Labels', message);
        }
        throw error;
      }

      // Generate filename with current date
      const fileName = `bottle-labels-${new Date().toISOString().split('T')[0]}.pdf`;

      // Share the PDF using the utility function
      await sharePdfBlob({
        blob,
        filename: fileName,
        dialogTitle: 'Share Labels PDF',
      });
    } catch (error) {
      console.error('PDF download error:', error);
      throw error;
    } finally {
      setIsPrinting(false);
    }
  };

  return { handlePrintLabels, isPrinting };
};

