import { Paper, Typography, Box, Button, Alert } from '@mui/material';
import { Download } from '@mui/icons-material';
import { useMutation } from '@tanstack/react-query';
import { exportFilename, getAccountExport, saveBlob } from '../../api/exports';

// Full-account JSON backup. Free for everyone: your data is yours to take.
export function DataExport() {
  // Saved inside mutationFn, which returns nothing, so the mutation's state
  // doesn't keep the (possibly large) backup alive after the download starts.
  const accountExport = useMutation({
    mutationFn: async () => {
      saveBlob(await getAccountExport(), exportFilename('meadcorner-export', 'json'));
    },
  });

  return (
    <Paper
      component="section"
      square
      sx={{ py: 3, borderBottom: 1, borderColor: 'divider', bgcolor: 'transparent' }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Download sx={{ mr: 2, fontSize: 28, color: 'primary.main' }} />
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Your Data
        </Typography>
      </Box>

      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Download a copy of everything in your account: profile, batches, recipes, journal entries,
        hydrometer readings, Magic Tags and comments. Photos are included as links. To open one
        batch in a spreadsheet, use Export CSV on the batch page.
      </Typography>

      {accountExport.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {accountExport.error?.message ?? 'Export failed. Please try again.'}
        </Alert>
      )}

      <Button
        variant="outlined"
        startIcon={<Download />}
        onClick={() => accountExport.mutate()}
        disabled={accountExport.isPending}
      >
        {accountExport.isPending ? 'Preparing download…' : 'Download my data (JSON)'}
      </Button>
    </Paper>
  );
}
