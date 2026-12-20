import { batchJournalCsv } from '@/api/exports';
import { useErrorHandler } from '@/hooks/useErrorHandler';
import { exportFilename, saveExport } from '@/utils/exportFile';
import { useMutation } from '@tanstack/react-query';

// Batch journal and hydrometer readings as a CSV: the share sheet on iOS and
// Android, a download on the web.
export const useExportBatchCsv = () => {
    const handleError = useErrorHandler();

    return useMutation({
        mutationFn: ({ id, name }: { id: number; name: string }) =>
            saveExport(batchJournalCsv(id), exportFilename(`${name} journal`, 'csv'), 'csv', 'Export batch CSV'),
        onError: handleError,
    });
};
