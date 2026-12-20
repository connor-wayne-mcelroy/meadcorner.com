import { updatePhotoSchema, type UpdatePhoto } from '@/schemas/photos';
import type { Photo } from '@/api/photos';
import { confirmDelete } from '@/utils/alerts';
import { getResizedUrl } from '@/utils/imageUtils';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppTheme } from '@/theme';
import { FormField } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import { Image } from 'expo-image';
import React, { useEffect } from 'react';
import { Controller, FormProvider, useForm, useFormContext } from 'react-hook-form';
import { Modal, StyleSheet, View } from 'react-native';
import { useDeletePhoto } from './useDeletePhoto';
import { useUpdatePhoto } from './useUpdatePhoto';

import { DatePicker } from '@/components/DatePicker';
import { UpdateForm } from '@/components/UpdateForm';

// Custom PhotoForm for update modal that only shows existing image
function UpdatePhotoForm({ photo }: { photo: Photo }) {
  const { control } = useFormContext<UpdatePhoto>();
  const theme = useAppTheme();

  return (
    <View style={styles.container}>
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: getResizedUrl(photo.url, 1080) }}
          style={styles.preview}
          contentFit="contain"
        />
      </View>

      <Controller
        name="date"
        control={control}
        render={({ field: { onChange, value } }) => (
          <DatePicker value={value || ''} onChange={onChange} label="Date" />
        )}
      />

      <Controller
        name="caption"
        control={control}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <FormField
            placeholder="Add a caption (optional)"
            value={value || ''}
            onChangeText={onChange}
            multiline
            numberOfLines={2}
            leftIcon={<Icon name="note" type="material" size={20} color={theme.colors.muted} />}
            containerStyle={styles.input}
            maxLength={10000}
            error={error?.message}
            style={{ color: theme.colors.muted }}
          />
        )}
      />
    </View>
  );
}

interface UpdatePhotoModalProps {
  photo: Photo;
  onClose: () => void;
}

export function UpdatePhotoModal({ photo, onClose }: UpdatePhotoModalProps) {
  const methods = useForm<UpdatePhoto>({
    resolver: zodResolver(updatePhotoSchema),
    defaultValues: {
      caption: photo.caption || '',
      date: photo.date ?? undefined,
    },
  });

  const updatePhotoMutation = useUpdatePhoto(photo.batchId, onClose);
  const deletePhotoMutation = useDeletePhoto(photo.batchId, onClose);

  // Reset form when modal opens/closes or photo changes
  useEffect(() => {
    if (photo) {
      methods.reset({
        caption: photo.caption || '',
        date: photo.date ?? undefined,
      });
    }
  }, [photo, methods]);

  const handleSubmit = methods.handleSubmit((data) => {
    const payload = {
      photoId: photo.id,
      data: {
        caption: data.caption || '',
        date: data.date || photo.date || undefined,
      },
    };

    updatePhotoMutation.mutate(payload);
  });

  const handleDelete = () => {
    confirmDelete('Photo', () =>
      deletePhotoMutation.mutate({ photoId: photo.id, photoUrl: photo.url })
    );
  };

  const isSubmitting = updatePhotoMutation.isPending || deletePhotoMutation.isPending;

  return (
    <Modal animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <UpdateForm
        onClose={onClose}
        actionButton={{
          title: 'Update Photo',
          onPress: handleSubmit,
          disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty,
          loading: isSubmitting,
        }}
        onDelete={handleDelete}
      >
        <FormProvider {...methods}>
          <UpdatePhotoForm photo={photo} />
        </FormProvider>
      </UpdateForm>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  input: {
    marginBottom: 16,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  dateText: {
    marginLeft: 8,
    fontSize: 16,
  },
  imageContainer: {
    position: 'relative',
    marginBottom: 16,
    minHeight: 200,
    maxHeight: 400,
  },
  preview: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  imageOverlay: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  imageLabel: {
    color: 'white',
    fontSize: 12,
    fontWeight: '500',
  },
});
