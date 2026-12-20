import type { StepFeedItem } from '@/components/Journal/types';
import type { UpdateStepFeed } from '@/schemas/stepFeeds';
import { updateStepFeedSchema } from '@/schemas/stepFeeds';
import { StepFeedFormFields } from '@/screens/BatchDetails/Journal/components/StepFeedFormFields';
import { UpdateForm } from '@/components/UpdateForm';
import { confirmDelete } from '@/utils/alerts';
import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Modal } from 'react-native';
import { useDeleteStepFeed } from './useDeleteStepFeed';
import { useUpdateStepFeed } from './useUpdateStepFeed';

interface UpdateStepFeedModalProps {
  stepFeed: StepFeedItem;
  onClose: () => void;
}

function toDefaults(stepFeed: StepFeedItem): UpdateStepFeed {
  return {
    date: stepFeed.date,
    preFeedingSg: stepFeed.preFeedingSg,
    postFeedingSg: stepFeed.postFeedingSg,
    volumeChange: stepFeed.volumeChange ?? null,
    volumeChangeUnitId: stepFeed.volumeChangeUnitId ?? null,
    ingredientsNote: stepFeed.ingredientsNote ?? null,
    notes: stepFeed.notes ?? null,
  };
}

export function UpdateStepFeedModal({ stepFeed, onClose }: UpdateStepFeedModalProps) {
  const methods = useForm<UpdateStepFeed>({
    defaultValues: toDefaults(stepFeed),
    resolver: zodResolver(updateStepFeedSchema),
    mode: 'onChange',
  });

  const updateMutation = useUpdateStepFeed(stepFeed.batchId, onClose);
  const deleteMutation = useDeleteStepFeed(stepFeed.batchId, onClose);

  useEffect(() => {
    methods.reset(toDefaults(stepFeed));
  }, [stepFeed, methods]);

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    updateMutation.mutate({ feedId: stepFeed.id, data });
  };

  const handleDelete = () => {
    confirmDelete('Step Feeding', () => deleteMutation.mutate(stepFeed.id));
  };

  const isSubmitting = updateMutation.isPending;

  return (
    <Modal
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <UpdateForm
        onClose={onClose}
        actionButton={{
          title: 'Update Step Feeding',
          onPress: methods.handleSubmit(onSubmit),
          disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty,
          loading: isSubmitting,
        }}
        onDelete={handleDelete}
      >
        <FormProvider {...methods}>
          <StepFeedFormFields isPending={isSubmitting} />
        </FormProvider>
      </UpdateForm>
    </Modal>
  );
}
