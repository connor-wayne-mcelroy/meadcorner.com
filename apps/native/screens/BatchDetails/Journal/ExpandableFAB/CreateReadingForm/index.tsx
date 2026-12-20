import { CreateForm } from '@/components/CreateForm';
import { createReadingSchema, readingDefaults, type CreateReading } from '@/schemas/readings';
import { ReadingFormFields } from '@/screens/BatchDetails/Journal/components/ReadingFormFields';
import { useReadings } from '@/screens/BatchDetails/hooks/useReadings';
import { zodResolver } from '@hookform/resolvers/zod';
import React from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useCreateReading } from './useCreateReading';

interface CreateReadingFormProps {
  batchId: number;
  onClose: () => void;
}

export function CreateReadingForm({ batchId, onClose }: CreateReadingFormProps) {
  const methods = useForm<CreateReading>({
    defaultValues: readingDefaults(),
    resolver: zodResolver(createReadingSchema),
    mode: 'onChange',
  });

  const createReadingMutation = useCreateReading(batchId, onClose);

  // Check if there's already a final reading
  const { data: existingReadings = [] } = useReadings(batchId);
  const hasExistingFinalReading = existingReadings.some((reading) => reading.isFinal);

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    createReadingMutation.mutate(data);
  };

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  const isSubmitting = createReadingMutation.isPending;

  return (
    <CreateForm
      onClose={handleClose}
      actionButton={{
        title: 'Add Reading',
        onPress: methods.handleSubmit(onSubmit),
        disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty,
        loading: isSubmitting,
      }}
    >
      <FormProvider {...methods}>
        <ReadingFormFields
          isPending={isSubmitting}
          hasExistingFinalReading={hasExistingFinalReading}
          isEditMode={false}
        />
      </FormProvider>
    </CreateForm>
  );
}
