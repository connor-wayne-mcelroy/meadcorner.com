import { BatchFormFields } from '@/components/BatchFormFields';
import { CreateForm } from '@/components/CreateForm';
import { createBatchSchema, type CreateMeadBatch } from '@/schemas/batch';
import { Unit } from '@/api/units';
import { litersToGallons } from '@/utils/volumeUtils';
import { zodResolver } from '@hookform/resolvers/zod';
import React from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useCreateBatch } from './useCreateBatch';

interface CreateBatchFormProps {
  preferredVolumeUnit: Unit;
  onClose: () => void;
}

export function CreateBatchForm({ preferredVolumeUnit, onClose }: CreateBatchFormProps) {
  const createBatch = useCreateBatch();

  const methods = useForm<CreateMeadBatch>({
    defaultValues: {
      name: '',
      description: '',
      startDate: new Date().toISOString(),
      fermentationCompleted: false,
      fermentationCompletedAt: null,
      color: undefined,
      gallons: preferredVolumeUnit.key === 'liters' ? litersToGallons(5) : 1,
      preferredVolumeUnitId: preferredVolumeUnit.id,
    },
    resolver: zodResolver(createBatchSchema),
    mode: 'onChange',
  });
  const { isDirty, isValid } = methods.formState;

  const onSubmit = (data: CreateMeadBatch) => {
    createBatch.mutate(data, { onSuccess: onClose });
  };

  return (
    <CreateForm
      onClose={onClose}
      actionButton={{
        title: 'Create',
        onPress: methods.handleSubmit(onSubmit),
        disabled: !isValid || createBatch.isPending || !isDirty,
        loading: createBatch.isPending,
      }}
    >
      <FormProvider {...methods}>
        <BatchFormFields isSubmitting={createBatch.isPending} />
      </FormProvider>
    </CreateForm>
  );
}
