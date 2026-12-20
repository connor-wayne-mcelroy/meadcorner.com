import { CreateForm } from '@/components/CreateForm';
import { useInAppReview } from '@/contexts/InAppReviewContext';
import {
  createTastingNoteSchema,
  tastingNoteDefaults,
  type CreateTastingNote,
} from '@/schemas/tastingNotes';
import { TastingNoteForm } from '@/screens/BatchDetails/Journal/components/TastingNoteForm';
import { zodResolver } from '@hookform/resolvers/zod';
import React from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useCreateTastingNote } from './useCreateTastingNote';

interface CreateTastingNoteFormProps {
  batchId: number;
  onClose: () => void;
}

export function CreateTastingNoteForm({ batchId, onClose }: CreateTastingNoteFormProps) {
  const { recordMeaningfulAction, maybePromptForReview } = useInAppReview();
  const methods = useForm<CreateTastingNote>({
    defaultValues: tastingNoteDefaults(),
    resolver: zodResolver(createTastingNoteSchema),
    mode: 'onChange',
  });

  const handleSuccess = () => {
    recordMeaningfulAction();
    onClose();
    setTimeout(() => maybePromptForReview(), 600);
  };

  const createTastingNoteMutation = useCreateTastingNote(batchId, handleSuccess);

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    createTastingNoteMutation.mutate({
      ...data,
      notes: data.notes || '',
    });
  };

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  const isSubmitting = createTastingNoteMutation.isPending;

  return (
    <CreateForm
      onClose={handleClose}
      actionButton={{
        title: 'Add Tasting Note',
        onPress: methods.handleSubmit(onSubmit),
        disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty,
        loading: isSubmitting,
      }}
    >
      <FormProvider {...methods}>
        <TastingNoteForm isPending={isSubmitting} />
      </FormProvider>
    </CreateForm>
  );
}
