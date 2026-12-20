import { accountBackup } from '@/api/exports';
import { useErrorHandler } from '@/hooks/useErrorHandler';
import { exportFilename, saveExport } from '@/utils/exportFile';
import { useMutation } from '@tanstack/react-query';

// Full-account JSON backup: the share sheet on iOS and Android, a download on
// the web.
export const useAccountExport = () => {
    const handleError = useErrorHandler();

    return useMutation({
        mutationFn: () =>
            saveExport(accountBackup(), exportFilename('meadcorner-export', 'json'), 'json', 'Export my data'),
        onError: handleError,
    });
};
