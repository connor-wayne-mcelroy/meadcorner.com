import { CreateForm } from '@/components/CreateForm';
import { createStepFeedSchema, stepFeedDefaults, type CreateStepFeed } from '@/schemas/stepFeeds';
import { StepFeedFormFields } from '@/screens/BatchDetails/Journal/components/StepFeedFormFields';
import { zodResolver } from '@hookform/resolvers/zod';
import React from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useCreateStepFeed } from './useCreateStepFeed';

interface CreateStepFeedFormProps {
  batchId: number;
  onClose: () => void;
}

export function CreateStepFeedForm({ batchId, onClose }: CreateStepFeedFormProps) {
  const methods = useForm<CreateStepFeed>({
    defaultValues: stepFeedDefaults(),
    resolver: zodResolver(createStepFeedSchema),
    mode: 'onChange',
  });

  const {
    formState: { isValid, isDirty },
  } = methods;

  const mutation = useCreateStepFeed(batchId, () => {
    methods.reset();
    onClose();
  });

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    mutation.mutate(data);
  };

  const isSubmitting = mutation.isPending;

  return (
    <CreateForm
      onClose={handleClose}
      actionButton={{
        title: 'Add Step Feeding',
        onPress: methods.handleSubmit(onSubmit),
        disabled: isSubmitting || !isValid || !isDirty,
        loading: isSubmitting,
      }}
    >
      <FormProvider {...methods}>
        <StepFeedFormFields isPending={isSubmitting} />
      </FormProvider>
    </CreateForm>
  );
}
