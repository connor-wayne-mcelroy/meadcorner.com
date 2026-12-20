import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Alert,
} from '@mui/material';
import { ConfirmDialog } from '../../../../../components/ConfirmDialog';
import { PhotoForm } from '../../components/PhotoForm';
import { useUpdatePhoto } from './useUpdatePhoto';
import { useDeletePhoto } from './useDeletePhoto';
import type { Photo } from '../../../../../api/photos';
import { updatePhotoSchema, type UpdatePhoto } from '../../../../../schemas/photos';
import { getResizedUrl } from '../../../../../utils/imageUtils';

interface UpdatePhotoDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
  photo: Photo;
}

export function UpdatePhotoDialog({
  open,
  onClose,
  batchId,
  photo,
}: UpdatePhotoDialogProps) {
  const [cleanupWarning, setCleanupWarning] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const methods = useForm<UpdatePhoto>({
    defaultValues: {
      date: photo.date ?? undefined,
      caption: photo.caption || '',
    },
    resolver: zodResolver(updatePhotoSchema),
    mode: 'onChange',
  });

  useEffect(() => {
    methods.reset({
      date: photo.date ?? undefined,
      caption: photo.caption || '',
    });
  }, [photo, methods]);

  const updatePhotoMutation = useUpdatePhoto({
    batchId,
    onSuccess: () => {
      methods.reset();
      onClose();
    }
  });
  const deletePhotoMutation = useDeletePhoto({
    batchId,
    onSuccess: (confirmed) => {
      setShowDeleteConfirm(false);
      if (!confirmed) {
        setCleanupWarning(true);
        return;
      }
      methods.reset();
      onClose();
    }
  });

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    updatePhotoMutation.mutate({
      photoId: photo.id,
      data,
    });
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = () => {
    deletePhotoMutation.mutate({ photoId: photo.id, photoUrl: photo.url });
  };

  const handleClose = () => {
    setCleanupWarning(false);
    setShowDeleteConfirm(false);
    methods.reset();
    onClose();
  };

  const isPending = updatePhotoMutation.isPending || deletePhotoMutation.isPending;

  if (cleanupWarning && open) {
    return (
      <Dialog open onClose={handleClose}>
        <DialogTitle>Photo removed from journal</DialogTitle>
        <DialogContent>We could not confirm removal of all stored copies. Contact support if you need help removing them.</DialogContent>
        <DialogActions><Button onClick={handleClose}>Close</Button></DialogActions>
      </Dialog>
    );
  }

  return (
    <>
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <FormProvider {...methods}>
          <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
            <DialogTitle>Edit Photo</DialogTitle>
            <DialogContent>
              {updatePhotoMutation.isError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  Failed to update photo. Please try again.
                </Alert>
              )}
              
              {/* Photo Preview */}
              <Box sx={{ mb: 3, textAlign: 'center' }}>
                <img
                  src={getResizedUrl(photo.url, 1080)}
                  alt={photo.caption || 'Batch photo'}
                  style={{
                    maxWidth: '100%',
                    maxHeight: 200,
                    objectFit: 'cover',
                    borderRadius: 8,
                  }}
                />
              </Box>

              {/* Edit Form */}
              <PhotoForm isPending={isPending} />
            </DialogContent>
            <DialogActions>
              <Button
                onClick={handleDeleteClick}
                color="error"
                disabled={isPending}
              >
                {deletePhotoMutation.isPending ? 'Deleting...' : 'Delete'}
              </Button>
              <Button onClick={handleClose}>Cancel</Button>
              <Button
                type="submit"
                variant="contained"
                disabled={isPending || !methods.formState.isValid || !methods.formState.isDirty}
              >
                {updatePhotoMutation.isPending ? 'Saving...' : 'Save'}
              </Button>
            </DialogActions>
          </Box>
        </FormProvider>
      </Dialog>

      <ConfirmDialog
        open={showDeleteConfirm}
        title="Delete Photo"
        description="Are you sure you want to delete this photo? This action cannot be undone."
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteConfirm}
        isSubmitting={deletePhotoMutation.isPending}
      />
    </>
  );
} 