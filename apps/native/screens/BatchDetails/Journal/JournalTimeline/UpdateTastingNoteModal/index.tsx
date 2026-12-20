import { UpdateForm } from "@/components/UpdateForm";
import type { UpdateTastingNote } from "@/schemas/tastingNotes";
import { updateTastingNoteSchema } from "@/schemas/tastingNotes";
import type { TastingNote } from "@/api/tastingNotes";
import { TastingNoteForm } from "@/screens/BatchDetails/Journal/components/TastingNoteForm";
import { confirmDelete } from "@/utils/alerts";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { Modal } from "react-native";
import { useDeleteTastingNote } from "./useDeleteTastingNote";
import { useUpdateTastingNote } from "./useUpdateTastingNote";

interface UpdateTastingNoteModalProps {
  tastingNote: TastingNote;
  onClose: () => void;
}

export function UpdateTastingNoteModal({
  tastingNote,
  onClose,
}: UpdateTastingNoteModalProps) {
  const methods = useForm<UpdateTastingNote>({
    defaultValues: {
      rating: tastingNote.rating,
      notes: tastingNote.notes || '',
      date: tastingNote.date,
    },
    resolver: zodResolver(updateTastingNoteSchema),
    mode: 'onChange',
  });

  const updateTastingNoteMutation = useUpdateTastingNote(tastingNote.batchId, onClose);
  const deleteTastingNoteMutation = useDeleteTastingNote(tastingNote.batchId, onClose);

  // Reset form when modal opens/closes or tastingNote changes
  useEffect(() => {
    if (tastingNote) {
      methods.reset({
        rating: tastingNote.rating,
        notes: tastingNote.notes || '',
        date: tastingNote.date,
      });
    }
  }, [tastingNote, methods]);

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    const payload = {
      noteId: tastingNote.id,
      data: {
        ...data,
        notes: data.notes || '',
      },
    };

    updateTastingNoteMutation.mutate(payload);
  };

  const handleDelete = () => {
    confirmDelete('Tasting Note', () => deleteTastingNoteMutation.mutate(tastingNote.id));
  };

  const isSubmitting = updateTastingNoteMutation.isPending;

  return (
    <Modal
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <UpdateForm
        onClose={onClose}
        actionButton={{
          title: "Update Tasting Note",
          onPress: methods.handleSubmit(onSubmit),
          disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty,
          loading: isSubmitting,
        }}
        onDelete={handleDelete}
      >
        <FormProvider {...methods}>
          <TastingNoteForm
            isPending={isSubmitting}
          />
        </FormProvider>
      </UpdateForm>
    </Modal>
  );
} 