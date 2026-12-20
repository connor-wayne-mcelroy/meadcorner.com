import { CreateForm } from '@/components/CreateForm';
import { createNoteSchema, noteDefaults, type CreateNote } from '@/schemas/notes';
import { NoteForm } from '@/screens/BatchDetails/Journal/components/NoteForm';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { useCreateNote } from './useCreateNote';

interface CreateNoteFormProps {
  batchId: number;
  onClose: () => void;
}

export function CreateNoteForm({ batchId, onClose }: CreateNoteFormProps) {
  const methods = useForm<CreateNote>({
    defaultValues: noteDefaults(),
    resolver: zodResolver(createNoteSchema),
    mode: 'onChange',
  });

  const createNoteMutation = useCreateNote(batchId, onClose);

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    createNoteMutation.mutate({
      ...data,
      title: data.title || null,
    });
  };

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  const isSubmitting = createNoteMutation.isPending;

  return (
    <CreateForm
      onClose={handleClose}
      actionButton={{
        title: 'Add Note',
        onPress: methods.handleSubmit(onSubmit),
        disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty,
        loading: isSubmitting,
      }}
    >
      <FormProvider {...methods}>
        <NoteForm isPending={isSubmitting} />
      </FormProvider>
    </CreateForm>
  );
}
