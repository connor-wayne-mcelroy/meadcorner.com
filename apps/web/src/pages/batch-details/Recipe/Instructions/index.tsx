import { Box, TextField, Typography, Button, Stack } from '@mui/material';
import { Save as SaveIcon } from '@mui/icons-material';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useUpdateBatch } from '../../useUpdateBatch';
import { updateBatchSchema, type UpdateMeadBatch } from '../../../../schemas/batch';
import type { MeadBatch } from '../../../../api/batches';

interface InstructionsProps {
  batch: MeadBatch;
}

export function Instructions({ batch }: InstructionsProps) {
  const methods = useForm<UpdateMeadBatch>({
    defaultValues: {
      recipeInstructions: batch.recipeInstructions || '',
    },
    resolver: zodResolver(updateBatchSchema),
    mode: 'onChange',
  });

  const updateBatch = useUpdateBatch({ 
    batchId: batch.id,
    onSuccess: () => {
      // Reset the form with the current values to clear the dirty state
      methods.reset({ recipeInstructions: methods.getValues('recipeInstructions') });
    },
  });

  const onSubmit = (data: UpdateMeadBatch) => {
    updateBatch.mutate(data);
  };

  return (
    <FormProvider {...methods}>
      <Box component="form" onSubmit={methods.handleSubmit(onSubmit)} sx={{ mb: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            Instructions
          </Typography>
          <Button
            type="submit"
            variant="contained"
            size="small"
            startIcon={<SaveIcon />}
            disabled={updateBatch.isPending || !methods.formState.isDirty}
          >
            {updateBatch.isPending ? 'Saving...' : 'Save'}
          </Button>
        </Stack>

        <TextField
          multiline
          rows={8}
          fullWidth
          placeholder="Document your recipe steps, brewing process, and any important notes here. This helps you replicate your recipe and share it with others!"
          {...methods.register('recipeInstructions')}
          variant="outlined"
          sx={{
            '& .MuiOutlinedInput-root': {
              backgroundColor: 'background.paper',
            },
          }}
        />
      </Box>
    </FormProvider>
  );
} 