import {
  Dialog,
  DialogTitle,
} from '@mui/material';
import type { MeadBatch } from '../../../../api/batches';
import { EditBatchForm } from './EditBatchForm';

interface EditBatchDialogProps {
  open: boolean;
  onClose: () => void;
  batch: MeadBatch;
}

export function EditBatchDialog({ open, onClose, batch }: EditBatchDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Edit Batch</DialogTitle>
      <EditBatchForm
        batch={batch}
        onClose={onClose}
      />
    </Dialog>
  );
}
