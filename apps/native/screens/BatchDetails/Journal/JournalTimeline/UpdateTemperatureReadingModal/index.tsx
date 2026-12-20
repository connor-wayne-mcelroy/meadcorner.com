import { UpdateForm } from "@/components/UpdateForm";
import {
  updateTemperatureReadingSchema,
  type UpdateTemperatureReading,
} from "@/schemas/temperatureReadings";
import type { TemperatureReading } from "@/api/temperatureReadings";
import { TemperatureReadingForm } from "@/screens/BatchDetails/Journal/components/TemperatureReadingForm";
import { confirmDelete } from "@/utils/alerts";
import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Modal } from "react-native";
import { useDeleteTemperatureReading } from "./useDeleteTemperatureReading";
import { useUpdateTemperatureReading } from "./useUpdateTemperatureReading";

interface UpdateTemperatureReadingModalProps {
  reading: TemperatureReading;
  onClose: () => void;
}

export function UpdateTemperatureReadingModal({
  reading,
  onClose,
}: UpdateTemperatureReadingModalProps) {
  const methods = useForm<UpdateTemperatureReading>({
    resolver: zodResolver(updateTemperatureReadingSchema),
    defaultValues: {
      unit: reading.unit,
      temperature: reading.temperature,
      date: reading.date,
      notes: reading.notes ?? "",
    },
  });

  const updateMutation = useUpdateTemperatureReading(reading.batchId, onClose);
  const deleteMutation = useDeleteTemperatureReading(reading.batchId, onClose);

  useEffect(() => {
    methods.reset({
      unit: reading.unit,
      temperature: reading.temperature,
      date: reading.date,
      notes: reading.notes ?? "",
    });
  }, [reading, methods]);

  const handleSubmit = methods.handleSubmit((data) => {
    updateMutation.mutate({
      id: reading.id,
      data,
    });
  });

  const handleDelete = () => {
    confirmDelete('Temperature Reading', () => deleteMutation.mutate(reading.id));
  };

  const isSubmitting = updateMutation.isPending || deleteMutation.isPending;

  return (
    <Modal
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <UpdateForm
        onClose={onClose}
        actionButton={{
          title: "Update Temperature Reading",
          onPress: handleSubmit,
          disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty,
          loading: isSubmitting,
        }}
        onDelete={handleDelete}
      >
        <FormProvider {...methods}>
          <TemperatureReadingForm
            isPending={isSubmitting}
            isEditMode={true}
          />
        </FormProvider>
      </UpdateForm>
    </Modal>
  );
}
