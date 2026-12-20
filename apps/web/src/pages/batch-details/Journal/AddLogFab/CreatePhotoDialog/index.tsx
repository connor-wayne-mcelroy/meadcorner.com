import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
} from '@mui/material';
import { BatchPhotoUpload } from './BatchPhotoUpload';

interface CreatePhotoDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
}

export function CreatePhotoDialog({
  open,
  onClose,
  batchId,
}: CreatePhotoDialogProps) {
  const handleClose = () => {
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <Box component="form">
        <DialogTitle>Add Photo</DialogTitle>
        <DialogContent>
          <BatchPhotoUpload batchId={batchId} onUploadComplete={handleClose} />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
} 