import { createPhotoSchema, type CreatePhoto } from '@/schemas/photos';
import { PhotoForm } from '@/screens/BatchDetails/Journal/components/PhotoForm';

import { CreateForm } from '@/components/CreateForm';
import { useAuthContext } from '@/hooks/useAuthContext';
import { journalPhotoTarget } from '@/utils/pickPhoto';
import { zodResolver } from '@hookform/resolvers/zod';

import { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useCreatePhoto } from './useCreatePhoto';

interface CreatePhotoFormProps {
  batchId: number;
  onClose: () => void;
  /** A photo recovered after Android restarted the app mid-capture. */
  initialPhotoUri?: string | null;
}

export function CreatePhotoForm({ batchId, onClose, initialPhotoUri }: CreatePhotoFormProps) {
  const methods = useForm<CreatePhoto>({
    resolver: zodResolver(createPhotoSchema),
    defaultValues: { caption: '', url: '', date: new Date().toISOString() },
  });

  const uid = useAuthContext().user?.uid;
  const recoveryTarget = uid ? journalPhotoTarget(uid, batchId) : undefined;

  const { setValue } = methods;
  useEffect(() => {
    // Mark it dirty so the recovered photo can be saved straight away.
    if (initialPhotoUri)
      setValue('url', initialPhotoUri, { shouldDirty: true, shouldValidate: true });
  }, [initialPhotoUri, setValue]);

  const createPhotoMutation = useCreatePhoto(batchId, onClose);

  const handleSubmit = methods.handleSubmit((data) => {
    if (!data.url) return;

    const payload = {
      caption: data.caption || '',
      url: data.url,
      date: data.date,
    };

    createPhotoMutation.mutate(payload);
  });

  const handleClose = () => {
    onClose();
  };

  const isSubmitting = createPhotoMutation.isPending;

  return (
    <CreateForm
      onClose={handleClose}
      actionButton={{
        title: isSubmitting ? 'Processing...' : 'Add Photo',
        onPress: handleSubmit,
        disabled: isSubmitting || !methods.watch('url'),
        loading: isSubmitting,
      }}
    >
      <FormProvider {...methods}>
        <PhotoForm showDelete={false} isProcessing={isSubmitting} recoveryTarget={recoveryTarget} />
      </FormProvider>
    </CreateForm>
  );
}
