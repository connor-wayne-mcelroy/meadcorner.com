import { downloadTagsPDF } from '../../api/tags';
import { useErrorHandler } from '../../hooks/useErrorHandler';
import { sharePdfBlob } from '../../utils/pdfUtils';

export function useDownloadPDF(part?: number) {
  const handleError = useErrorHandler();

  const handleDownloadPDF = async () => {
    // Get the blob from the API
    let blob: Blob;
    try {
      blob = await downloadTagsPDF(part);
    } catch (error) {
      handleError(error);
      return;
    }

    // Share the PDF using the utility function
    await sharePdfBlob({
      blob,
      filename: `mead-corner-labels-${part ?? 1}.pdf`,
      dialogTitle: 'Share Batch Journal Labels PDF',
    });
  };

  return { handleDownloadPDF };
}
