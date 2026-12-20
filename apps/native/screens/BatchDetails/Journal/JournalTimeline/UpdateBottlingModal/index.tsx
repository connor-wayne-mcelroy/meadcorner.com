import { UpdateForm } from "@/components/UpdateForm";
import type { UpdateBottling } from "@/schemas/bottlings";
import { updateBottlingSchema } from "@/schemas/bottlings";
import type { Bottling } from "@/api/bottlings";
import { BottlingFormFields } from "@/screens/BatchDetails/Journal/components/BottlingFormFields";
import { useCarbonationTypes } from "@/components/Journal/useCarbonationTypes";
import { zodResolver } from "@hookform/resolvers/zod";
import React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { confirmDelete } from "@/utils/alerts";
import { Modal } from "react-native";
import { useUnits } from "../../../hooks/useUnits";
import { useDeleteBottling } from "./useDeleteBottling";
import { useUpdateBottling } from "./useUpdateBottling";

interface UpdateBottlingModalProps {
  bottling: Bottling;
  onClose: () => void;
}

export function UpdateBottlingModal({
  bottling,
  onClose,
}: UpdateBottlingModalProps) {
  const { data: carbonationTypes = [], isLoading: carbonationTypesLoading } = useCarbonationTypes();
  const { data: units = [] } = useUnits();
  const updateBottlingMutation = useUpdateBottling(bottling.batchId, onClose);
  const deleteBottlingMutation = useDeleteBottling(bottling.batchId, onClose);

  const methods = useForm<UpdateBottling>({
    defaultValues: {
      date: bottling.date,
      bottleCount: bottling.bottleCount,
      bottleSize: bottling.bottleSize,
      unitId: bottling.unitId ?? undefined,
      carbonationTypeId: bottling.carbonationTypeId ?? undefined,
      notes: bottling.notes,
    },
    resolver: zodResolver(updateBottlingSchema),
    mode: 'onChange',
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    const payload = {
      form: data,
      bottlingId: bottling.id,
    };

    updateBottlingMutation.mutate(payload);
  };

  const handleDelete = () => {
    confirmDelete('Bottling', () => deleteBottlingMutation.mutate(bottling.id));
  };

  const isSubmitting = updateBottlingMutation.isPending;

  return (
    <Modal
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <UpdateForm
        onClose={onClose}
        actionButton={{
          title: "Update Bottling",
          onPress: methods.handleSubmit(onSubmit),
          disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty,
          loading: isSubmitting,
        }}
        onDelete={handleDelete}
      >
        <FormProvider {...methods}>
          <BottlingFormFields
            isPending={isSubmitting}
            units={units}
            carbonationTypes={carbonationTypes}
            carbonationTypesLoading={carbonationTypesLoading}
          />
        </FormProvider>
      </UpdateForm>
    </Modal>
  );
} 