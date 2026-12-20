import {
  Dialog,
  DialogTitle,
  DialogContent,
  Box,
  CircularProgress,
  Alert,
} from '@mui/material';
import { type CreateMeadBatch } from '../../../schemas/batch';
import { useUnits } from '../../batch-details/useUnits';
import { useMe } from '../../../hooks/useMe';
import { litersToGallons } from '../../../utils/volumeUtils';
import { CreateBatchForm } from './CreateBatchForm';

interface CreateBatchDialogProps {
  open: boolean;
  onClose: () => void;
}

export function CreateBatchDialog({ open, onClose }: CreateBatchDialogProps) {
  const { data: units = [], isPending: uPending } = useUnits();
  const { data: user, isPending: mePending } = useMe();

  if (uPending || mePending) {
    return (
      <Dialog open={open} onClose={onClose} fullWidth>
        <DialogContent>
          <Box display="flex" justifyContent="center" p={3}>
            <CircularProgress />
          </Box>
        </DialogContent>
      </Dialog>
    );
  }

  const preferred = units.find(u => u.id === user?.preferredVolumeUnitId);
  if (!preferred) {
    return (
      <Dialog open={open} onClose={onClose} fullWidth>
        <DialogContent>
          <Alert severity="error">No preferred volume unit found. Please set a preferred volume unit in your account settings.</Alert>
        </DialogContent>
      </Dialog>
    );
  }

  const defaults: CreateMeadBatch = {
    name: '',
    description: '',
    startDate: new Date().toISOString(),
    fermentationCompleted: false,
    fermentationCompletedAt: null,
    color: undefined,
    gallons: preferred.key === 'liters' ? litersToGallons(5) : 1,
    preferredVolumeUnitId: preferred.id,
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth>
      <DialogTitle>Create New Batch</DialogTitle>
      <CreateBatchForm
        defaults={defaults}
        onClose={onClose}
      />
    </Dialog>
  );
} 