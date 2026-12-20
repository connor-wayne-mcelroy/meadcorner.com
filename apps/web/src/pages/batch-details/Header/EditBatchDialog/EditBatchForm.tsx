import { useState } from 'react';
import {
    DialogContent,
    DialogActions,
    Button,
    Box,
} from '@mui/material';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { updateBatchSchema, type UpdateMeadBatch } from '../../../../schemas/batch';
import type { MeadBatch } from '../../../../api/batches';
import { BatchForm } from '../../../../components/BatchForm';
import { useUpdateBatch } from '../../useUpdateBatch';
import { useDeleteBatch } from './useDeleteBatch';
import { ConfirmDialog } from '../../../../components/ConfirmDialog';

interface EditBatchFormProps {
    batch: MeadBatch;
    onClose: () => void;
}

export function EditBatchForm({ batch, onClose }: EditBatchFormProps) {
    const [confirmOpen, setConfirmOpen] = useState(false);

    const updateBatch = useUpdateBatch({
        batchId: batch.id,
        onSuccess: onClose,
    });

    const deleteBatch = useDeleteBatch();

    const methods = useForm<UpdateMeadBatch>({
        defaultValues: {
            name: batch.name,
            description: batch.description || '',
            gallons: batch.gallons,
            startDate: batch.startDate,
            fermentationCompleted: batch.fermentationCompleted,
            fermentationCompletedAt: batch.fermentationCompletedAt,
            preferredVolumeUnitId: batch.preferredVolumeUnitId || undefined,
        },
        resolver: zodResolver(updateBatchSchema),
        mode: 'onChange',
    });

    const onSubmit = (data: UpdateMeadBatch) => {
        updateBatch.mutate(data);
    };

    const handleCancel = () => {
        methods.reset();
        onClose();
    };

    const openConfirm = () => setConfirmOpen(true);
    const closeConfirm = () => setConfirmOpen(false);
    const doDelete = () => deleteBatch.mutate(batch.id);

    const isPending = updateBatch.isPending || deleteBatch.isPending;
    const { isDirty, isValid } = methods.formState;

    return (
        <>
            <FormProvider {...methods}>
                <Box component="form" onSubmit={methods.handleSubmit(onSubmit)}>
                    <DialogContent>
                        <BatchForm isPending={isPending} />
                    </DialogContent>
                    <DialogActions>
                        <Button
                            onClick={openConfirm}
                            color="error"
                            disabled={isPending}
                        >
                            {deleteBatch.isPending ? 'Deleting...' : 'Delete'}
                        </Button>
                        <Button onClick={handleCancel} disabled={isPending}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="contained"
                            disabled={!isDirty || !isValid || isPending}
                        >
                            {updateBatch.isPending ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </DialogActions>
                </Box>
            </FormProvider>

            <ConfirmDialog
                open={confirmOpen}
                title="Delete Batch"
                description="Are you sure you want to delete this batch? This action cannot be undone."
                onClose={closeConfirm}
                onConfirm={doDelete}
                isSubmitting={deleteBatch.isPending}
            />
        </>
    );
}
