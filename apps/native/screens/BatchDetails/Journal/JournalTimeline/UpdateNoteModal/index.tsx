import { UpdateForm } from "@/components/UpdateForm";
import type { UpdateNote } from "@/schemas/notes";
import { updateNoteSchema } from "@/schemas/notes";
import type { Note } from "@/api/notes";
import { NoteForm } from "@/screens/BatchDetails/Journal/components/NoteForm";
import { confirmDelete } from "@/utils/alerts";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { Modal } from "react-native";
import { useDeleteNote } from "./useDeleteNote";
import { useUpdateNote } from "./useUpdateNote";

interface UpdateNoteModalProps {
  note: Note;
  onClose: () => void;
}

export function UpdateNoteModal({
  note,
  onClose,
}: UpdateNoteModalProps) {
  const methods = useForm<UpdateNote>({
    defaultValues: {
      title: note.title || '',
      content: note.content,
      date: note.date,
    },
    resolver: zodResolver(updateNoteSchema),
    mode: 'onChange',
  });

  const updateNoteMutation = useUpdateNote(note.batchId, onClose);
  const deleteNoteMutation = useDeleteNote(note.batchId, onClose);

  // Reset form when modal opens/closes or note changes
  useEffect(() => {
    if (note) {
      methods.reset({
        title: note.title || '',
        content: note.content,
        date: note.date,
      });
    }
  }, [note, methods]);

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    const payload = {
      noteId: note.id,
      data: {
        ...data,
        title: data.title || null,
      },
    };

    updateNoteMutation.mutate(payload);
  };

  const handleDelete = () => {
    confirmDelete('Note', () => deleteNoteMutation.mutate(note.id));
  };

  const isSubmitting = updateNoteMutation.isPending;

  return (
    <Modal
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <UpdateForm
        onClose={onClose}
        actionButton={{
          title: "Update Note",
          onPress: methods.handleSubmit(onSubmit),
          disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty,
          loading: isSubmitting,
        }}
        onDelete={handleDelete}
      >
        <FormProvider {...methods}>
          <NoteForm
            isPending={isSubmitting}
          />
        </FormProvider>
      </UpdateForm>
    </Modal>
  );
}
