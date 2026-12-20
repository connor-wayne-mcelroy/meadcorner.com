import { getRecipePdf } from '@/api/batches';
import { useErrorHandler } from '@/hooks/useErrorHandler';
import { sharePdfBlob } from '@/utils/pdfUtils';
import { useMutation } from '@tanstack/react-query';

export const useRecipePdf = () => {
    const handleError = useErrorHandler();

    return useMutation({
        mutationFn: getRecipePdf,
        onSuccess: async (blob) => {
            await sharePdfBlob({
                blob,
                filename: 'recipe.pdf',
                dialogTitle: 'Share Recipe PDF',
                onError: handleError,
            });
        },
        onError: (error) => {
            console.error('Error generating PDF:', error);
            handleError(error);
        },
    });
}; 