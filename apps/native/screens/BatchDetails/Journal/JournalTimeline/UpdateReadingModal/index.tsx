import { UpdateForm } from '@/components/UpdateForm';
import { updateReadingSchema, type UpdateReading } from '@/schemas/readings';
import type { Reading } from '@/api/readings';
import { ReadingFormFields } from '@/screens/BatchDetails/Journal/components/ReadingFormFields';
import { useReadings } from '@/screens/BatchDetails/hooks/useReadings';
import { confirmDelete } from '@/utils/alerts';
import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Modal } from 'react-native';
import { useDeleteReading } from './useDeleteReading';
import { useUpdateReading } from './useUpdateReading';

interface UpdateReadingModalProps {
  reading: Reading;
  onClose: () => void;
}

export function UpdateReadingModal({ reading, onClose }: UpdateReadingModalProps) {
  const methods = useForm<UpdateReading>({
    resolver: zodResolver(updateReadingSchema),
    defaultValues: {
      specificGravity: reading.specificGravity,
      date: reading.date,
      notes: reading.notes || '',
      isFinal: reading.isFinal,
    },
  });

  const updateReadingMutation = useUpdateReading(reading.batchId, onClose);
  const deleteReadingMutation = useDeleteReading(reading.batchId, onClose);

  // Check if there's already a final reading (excluding the current one being edited)
  const { data: existingReadings = [] } = useReadings(reading.batchId);
  const hasExistingFinalReading = existingReadings.some(
    (existingReading) => existingReading.isFinal && existingReading.id !== reading.id
  );

  // Reset form when modal opens/closes or reading changes
  useEffect(() => {
    if (reading) {
      methods.reset({
        specificGravity: reading.specificGravity,
        date: reading.date,
        notes: reading.notes || '',
        isFinal: reading.isFinal,
      });
    }
  }, [reading, methods]);

  const handleSubmit = methods.handleSubmit((data) => {
    const payload = {
      readingId: reading.id,
      wasFinal: reading.isFinal,
      data: {
        specificGravity: data.specificGravity,
        date: data.date,
        notes: data.notes,
        isFinal: data.isFinal,
      },
    };

    updateReadingMutation.mutate(payload);
  });

  const handleDelete = () => {
    confirmDelete('Reading', () => deleteReadingMutation.mutate(reading.id));
  };

  const isSubmitting = updateReadingMutation.isPending;

  return (
    <Modal animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <UpdateForm
        onClose={onClose}
        actionButton={{
          title: 'Update Reading',
          onPress: handleSubmit,
          disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty,
          loading: isSubmitting,
        }}
        onDelete={handleDelete}
      >
        <FormProvider {...methods}>
          <ReadingFormFields
            isPending={isSubmitting}
            hasExistingFinalReading={hasExistingFinalReading}
            isEditMode={true}
          />
        </FormProvider>
      </UpdateForm>
    </Modal>
  );
}
