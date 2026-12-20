import { useState } from 'react';
import { Box, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Snackbar, Alert } from '@mui/material';
import { Print as PrintIcon, Share as ShareIcon } from '@mui/icons-material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { duplicateBatch, getRecipePdf } from '../../../api/batches';
import type { DuplicateMeadBatch } from '../../../schemas/batch';
import type { MeadBatch } from '../../../api/batches';
import { duplicateBatchSchema } from '../../../schemas/batch';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToggleBatchCommunity } from './useToggleBatchCommunity';
import { PublishRecipeModal } from './PublishRecipeModal';

interface HeaderProps {
  batch: MeadBatch;
}

export function Header({ batch }: HeaderProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [isDuplicateModalOpen, setIsDuplicateModalOpen] = useState(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [showPublishSuccess, setShowPublishSuccess] = useState(false);
  const toggleCommunity = useToggleBatchCommunity(batch);

  const { control: duplicateControl, handleSubmit: handleDuplicateSubmit, formState } = useForm<DuplicateMeadBatch>({
    resolver: zodResolver(duplicateBatchSchema),
    defaultValues: {
      name: `${batch.name} (copy)`,
      startDate: new Date().toISOString(),
    },
    mode: 'onChange',
  });

  const duplicateBatchMutation = useMutation({
    mutationFn: (data: DuplicateMeadBatch) => duplicateBatch(batch.id, data),
    onSuccess: (newBatch) => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      setIsDuplicateModalOpen(false);
      navigate(`/batches/${newBatch.id}`);
    },
  });

  const printRecipeMutation = useMutation({
    mutationFn: () => getRecipePdf(batch.id),
    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${batch.name}-recipe.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    },
  });

  const onDuplicateSubmit = (data: DuplicateMeadBatch) => {
    duplicateBatchMutation.mutate(data);
  };

  const handlePrintRecipe = () => {
    printRecipeMutation.mutate();
  };

  const handlePublishRecipe = () => {
    setIsPublishModalOpen(true);
  };

  const handleConfirmPublish = () => {
    toggleCommunity.mutate(true, {
      onSuccess: () => {
        setIsPublishModalOpen(false);
        setShowPublishSuccess(true);
      },
    });
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            size="small"
            variant="outlined"
            color="primary"
            startIcon={<PrintIcon />}
            onClick={handlePrintRecipe}
            disabled={printRecipeMutation.isPending}
          >
            Print Recipe
          </Button>
          {!batch.showInCommunity && (
            <>
              <Button
                size="small"
                variant="outlined"
                color="primary"
                onClick={() => setIsDuplicateModalOpen(true)}
                disabled={duplicateBatchMutation.isPending}
              >
                Duplicate Recipe
              </Button>
              <Button
                size="small"
                variant="outlined"
                color="primary"
                startIcon={<ShareIcon />}
                onClick={handlePublishRecipe}
                disabled={toggleCommunity.isPending}
              >
                Publish Recipe
              </Button>
            </>
          )}
          {batch.showInCommunity && (
            <Button
              size="small"
              variant="outlined"
              color="primary"
              onClick={() => setIsDuplicateModalOpen(true)}
              disabled={duplicateBatchMutation.isPending}
            >
              Duplicate Recipe
            </Button>
          )}
        </Box>
      </Box>

      {/* Duplicate Dialog */}
      <Dialog open={isDuplicateModalOpen} onClose={() => setIsDuplicateModalOpen(false)}>
        <DialogTitle>Duplicate Recipe</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            This will copy your recipe as a starting template. Remember to log actual changes in the Journal when you start your new batch.
          </Typography>
          <Box component="form" onSubmit={handleDuplicateSubmit(onDuplicateSubmit)} sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 2 }}>
            <Controller
              name="name"
              control={duplicateControl}
              render={({ field, fieldState: { error } }) => (
                <TextField
                  {...field}
                  fullWidth
                  label="New Batch Name"
                  error={!!error}
                  helperText={error?.message}
                  slotProps={{ htmlInput: { maxLength: 255 } }}
                />
              )}
            />
            <Controller
              name="startDate"
              control={duplicateControl}
              render={({ field }) => (
                <DatePicker
                  {...field}
                  value={field.value ? dayjs(field.value) : null}
                  onChange={(date) => field.onChange(date?.toISOString() || '')}
                  label="Start Date"
                  slotProps={{
                    textField: {
                      fullWidth: true,
                    }
                  }}
                />
              )}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsDuplicateModalOpen(false)}>Cancel</Button>
          <Button
            onClick={handleDuplicateSubmit(onDuplicateSubmit)}
            variant="contained"
            disabled={duplicateBatchMutation.isPending || !formState.isValid || !formState.isDirty}
          >
            Duplicate
          </Button>
        </DialogActions>
      </Dialog>

      {/* Publish Recipe Modal */}
      <PublishRecipeModal
        open={isPublishModalOpen}
        onClose={() => setIsPublishModalOpen(false)}
        onConfirm={handleConfirmPublish}
        isSubmitting={toggleCommunity.isPending}
      />

      {/* Success Snackbar */}
      <Snackbar
        open={showPublishSuccess}
        autoHideDuration={3000}
        onClose={() => setShowPublishSuccess(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setShowPublishSuccess(false)} severity="success" sx={{ width: '100%' }}>
          Recipe published to the community successfully!
        </Alert>
      </Snackbar>
    </Box>
  );
} 
