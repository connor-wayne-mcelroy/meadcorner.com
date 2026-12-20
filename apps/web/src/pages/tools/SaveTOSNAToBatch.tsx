import { useState } from 'react';
import { Button } from '@mui/material';
import { Add, Refresh } from '@mui/icons-material';
import { BatchSelectorModal } from '../../components/BatchSelectorModal';
import { useAddTOSNAToBatch } from '../../hooks/useAddTOSNAToBatch';
import { useErrorSnackbar } from '../../hooks/useErrorSnackbar';
import type { MeadBatch } from '../../api/batches';
import type { TOSNA30Result } from '../../schemas/tosnaCalculator';

// Rendered only for a verified account: the save hook loads ingredients and
// the picker loads batches, both protected endpoints.
export function SaveTOSNAToBatch({ result }: { result: TOSNA30Result }) {
  const [open, setOpen] = useState(false);
  const { addTOSNAToBatch, isPending, isReady, loadFailed, retryLoad } = useAddTOSNAToBatch();
  const { showError, ErrorSnackbar } = useErrorSnackbar();

  const handleBatchSelected = (batch: MeadBatch) => {
    addTOSNAToBatch(
      { batch, tosnaResult: result },
      {
        onError: (error: Error) => {
          showError(error.message || 'Failed to add TOSNA to recipe');
        },
      },
    );
  };

  return (
    <>
      {loadFailed ? (
        // The ingredient or unit list didn't load, so a save can't be built.
        // Offer a retry here; the calculation on the page is kept.
        <Button variant="outlined" color="warning" startIcon={<Refresh />} onClick={retryLoad} sx={{ flex: 1 }}>
          Couldn&apos;t load your ingredients. Retry
        </Button>
      ) : (
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setOpen(true)}
          disabled={isPending || !isReady}
          sx={{ flex: 1 }}
        >
          {isPending ? 'Adding to Recipe...' : 'Add to Recipe'}
        </Button>
      )}
      <BatchSelectorModal
        open={open}
        onClose={() => setOpen(false)}
        onSelect={handleBatchSelected}
        title="Add TOSNA 3.0 to Recipe"
        searchPlaceholder="Search batches to add TOSNA ingredients..."
      />
      {ErrorSnackbar}
    </>
  );
}
