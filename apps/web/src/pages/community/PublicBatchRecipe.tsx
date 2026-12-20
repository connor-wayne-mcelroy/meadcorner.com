import { useState } from 'react';
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions, Typography, Snackbar, Alert } from '@mui/material';
import { FileDownload as FileDownloadIcon } from '@mui/icons-material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { importPublicBatch } from '../../api/batches';
import type { PublicBatch } from '../../api/batches';
import type { BatchIngredient } from '../../api/batchIngredients';
import { CommunityRecipeSection } from './CommunityRecipeSection';

interface PublicBatchRecipeProps {
  batch: PublicBatch;
  batchId: number;
}

export function PublicBatchRecipe({ batch, batchId }: PublicBatchRecipeProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [showError, setShowError] = useState(false);

  const importMutation = useMutation({
    mutationFn: () => importPublicBatch(batchId.toString()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      setShowImportDialog(true);
    },
    onError: () => {
      setShowError(true);
    },
  });

  const handleImport = () => {
    importMutation.mutate();
  };

  const handleGoToBatches = () => {
    setShowImportDialog(false);
    navigate('/');
  };

  const handleStayHere = () => {
    setShowImportDialog(false);
  };

  return (
    <Box>
      {/* Header with Import Button */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          paddingX: 2,
          paddingY: 1,
          borderBottom: 1,
          borderColor: 'divider',
          backgroundColor: 'background.paper',
        }}
      >
        <Button
          variant="text"
          size="small"
          startIcon={<FileDownloadIcon />}
          onClick={handleImport}
          disabled={importMutation.isPending}
          sx={{
            color: importMutation.isPending ? 'text.disabled' : 'primary.main',
            fontWeight: 500,
            fontSize: 14,
          }}
        >
          {importMutation.isPending ? 'Importing...' : 'Import Recipe'}
        </Button>
      </Box>

      {/* Recipe Content */}
      <Box sx={{ p: 3 }}>
        <CommunityRecipeSection
          ingredients={batch.batchIngredients as BatchIngredient[]}
          recipeInstructions={batch.batch.recipeInstructions ?? undefined}
        />
      </Box>

      {/* Import Success Dialog */}
      <Dialog open={showImportDialog} onClose={handleStayHere}>
        <DialogTitle>Recipe Imported</DialogTitle>
        <DialogContent>
          <Typography>
            This recipe has been imported into your batches. You can find it in the batches screen.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleStayHere}>Stay Here</Button>
          <Button onClick={handleGoToBatches} variant="contained">
            Go to Batches
          </Button>
        </DialogActions>
      </Dialog>

      {/* Error Snackbar */}
      <Snackbar
        open={showError}
        autoHideDuration={3000}
        onClose={() => setShowError(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setShowError(false)} severity="error" sx={{ width: '100%' }}>
          Failed to import recipe. Please try again.
        </Alert>
      </Snackbar>
    </Box>
  );
}

