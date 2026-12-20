import { Button, Snackbar, Alert } from '@mui/material';
import { FileDownloadOutlined } from '@mui/icons-material';
import { useMutation } from '@tanstack/react-query';
import { exportFilename, getBatchJournalCsv, saveBlob } from '../../../api/exports';
import type { MeadBatch } from '../../../api/batches';

interface ExportCsvButtonProps {
  batch: MeadBatch;
}

// Downloads the batch journal and hydrometer readings as a spreadsheet.
export function ExportCsvButton({ batch }: ExportCsvButtonProps) {
  // Saved inside mutationFn, which returns nothing, so the mutation's state
  // doesn't keep the file alive after the download starts.
  const exportCsv = useMutation({
    mutationFn: async () => {
      saveBlob(await getBatchJournalCsv(batch.id), exportFilename(`${batch.name} journal`, 'csv'));
    },
  });

  return (
    <>
      <Button
        size="small"
        variant="outlined"
        startIcon={<FileDownloadOutlined />}
        onClick={() => exportCsv.mutate()}
        disabled={exportCsv.isPending}
      >
        {exportCsv.isPending ? 'Exporting…' : 'Export CSV'}
      </Button>

      <Snackbar
        open={exportCsv.isError}
        autoHideDuration={5000}
        onClose={() => exportCsv.reset()}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => exportCsv.reset()} severity="error" sx={{ width: '100%' }}>
          {exportCsv.error?.message ?? 'Export failed. Please try again.'}
        </Alert>
      </Snackbar>
    </>
  );
}
