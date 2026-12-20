import { BatchFormFields } from '@/components/BatchFormFields';
import { UpdateForm } from '@/components/UpdateForm';
import { updateBatchSchema, UpdateMeadBatch } from '@/schemas/batch';
import type { MeadBatch } from '@/api/batches';
import { confirmDelete } from '@/utils/alerts';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import React from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useDeleteBatch } from '../useDeleteBatch';
import { useUpdateBatch } from './useUpdateBatch';

interface EditBatchProps {
  batch: MeadBatch;
  onClose: () => void;
}

export function EditBatch({ batch, onClose }: EditBatchProps) {
  const updateBatch = useUpdateBatch();
  const deleteBatch = useDeleteBatch();

  const methods = useForm<UpdateMeadBatch>({
    defaultValues: {
      name: batch.name,
      description: batch.description || undefined,
      gallons: batch.gallons,
      startDate: batch.startDate,
      fermentationCompleted: batch.fermentationCompleted,
      fermentationCompletedAt: batch.fermentationCompletedAt,
      color: batch.color || undefined,
      preferredVolumeUnitId: batch.preferredVolumeUnitId || undefined,
    },
    resolver: zodResolver(updateBatchSchema),
    mode: 'onChange',
  });

  const { isDirty, isValid } = methods.formState;

  const handleUpdate = (data: UpdateMeadBatch) => {
    updateBatch.mutate({ id: batch.id, data }, { onSuccess: onClose });
  };

  const handleDelete = async () => {
    confirmDelete('Batch', () => {
      deleteBatch.mutate(batch.id, {
        onSuccess: () => router.replace('/(app)'),
      });
    });
  };

  return (
    <UpdateForm
      onClose={onClose}
      onDelete={handleDelete}
      actionButton={{
        title: 'Save',
        onPress: methods.handleSubmit(handleUpdate),
        disabled: !isValid || updateBatch.isPending || !isDirty,
        loading: updateBatch.isPending,
      }}
    >
      <FormProvider {...methods}>
        <BatchFormFields isSubmitting={updateBatch.isPending} />
      </FormProvider>
    </UpdateForm>
  );
}
