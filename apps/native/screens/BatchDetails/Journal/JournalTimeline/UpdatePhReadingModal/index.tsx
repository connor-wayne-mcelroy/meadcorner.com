import { UpdateForm } from "@/components/UpdateForm";
import { updatePhReadingSchema, type UpdatePhReading } from "@/schemas/phReadings";
import type { PhReading } from "@/api/phReadings";
import { PhReadingForm } from "@/screens/BatchDetails/Journal/components/PhReadingForm";
import { confirmDelete } from "@/utils/alerts";
import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Modal } from "react-native";
import { useDeletePhReading } from "./useDeletePhReading";
import { useUpdatePhReading } from "./useUpdatePhReading";

interface UpdatePhReadingModalProps {
  phReading: PhReading;
  onClose: () => void;
}

export function UpdatePhReadingModal({
  phReading,
  onClose,
}: UpdatePhReadingModalProps) {
  const methods = useForm<UpdatePhReading>({
    resolver: zodResolver(updatePhReadingSchema),
    defaultValues: {
      phValue: phReading.phValue,
      date: phReading.date,
      notes: phReading.notes || "",
    },
  });

  const updatePhReadingMutation = useUpdatePhReading(phReading.batchId, onClose);
  const deletePhReadingMutation = useDeletePhReading(phReading.batchId, onClose);

  // Reset form when modal opens/closes or phReading changes
  useEffect(() => {
    if (phReading) {
      methods.reset({
        phValue: phReading.phValue,
        date: phReading.date,
        notes: phReading.notes || "",
      });
    }
  }, [phReading, methods]);

  const handleSubmit = methods.handleSubmit((data) => {
    const payload = {
      id: phReading.id,
      data: {
        phValue: data.phValue,
        date: data.date,
        notes: data.notes,
      },
    };

    updatePhReadingMutation.mutate(payload);
  });

  const handleDelete = () => {
    confirmDelete('pH Reading', () => deletePhReadingMutation.mutate(phReading.id));
  };

  const isSubmitting = updatePhReadingMutation.isPending || deletePhReadingMutation.isPending;

  return (
    <Modal
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <UpdateForm
        onClose={onClose}
        actionButton={{
          title: "Update pH Reading",
          onPress: handleSubmit,
          disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty,
          loading: isSubmitting,
        }}
        onDelete={handleDelete}
      >
        <FormProvider {...methods}>
          <PhReadingForm
            isPending={isSubmitting}
            isEditMode={true}
          />
        </FormProvider>
      </UpdateForm>
    </Modal>
  );
} 