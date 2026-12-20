import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { useState } from 'react';
import { assignTag } from '../../../api/tags';
import { useBatches } from '../../batches/useBatches';

interface AssignTagDialogProps {
  open: boolean;
  onClose: () => void;
  tagToken: string;
  onSuccess: () => void;
}

export function AssignTagDialog({ open, onClose, tagToken, onSuccess }: AssignTagDialogProps) {
  const { data: batches } = useBatches();
  const [selectedBatchId, setSelectedBatchId] = useState<number | ''>('');
  const [isAssigning, setIsAssigning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAssign = async () => {
    if (!selectedBatchId) return;

    setIsAssigning(true);
    setError(null);

    try {
      await assignTag({
        token: tagToken,
        batchId: selectedBatchId as number,
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign tag');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleClose = () => {
    setSelectedBatchId('');
    setError(null);
    onClose();
  };

  const allBatches = batches || [];

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Assign Code {tagToken.substring(0, 8)}...</DialogTitle>
      <DialogContent>
        <Box sx={{ mb: 2 }}>
          <Typography variant="body1" gutterBottom>
            Select a batch to assign this tag to:
          </Typography>
        </Box>

        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel>Select a batch</InputLabel>
          <Select
            value={selectedBatchId}
            label="Select a batch"
            onChange={(e) => setSelectedBatchId(e.target.value)}
          >
            {allBatches.map((batch) => (
              <MenuItem key={batch.id} value={batch.id}>
                {batch.name} ({batch.fermentationCompleted ? 'Complete' : 'Active'})
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {allBatches.length === 0 && (
          <Alert severity="info" sx={{ mb: 2 }}>
            No batches found. Create a new batch to assign this tag.
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={isAssigning}>
          Cancel
        </Button>
        <Button
          onClick={handleAssign}
          variant="contained"
          disabled={isAssigning || !selectedBatchId || allBatches.length === 0}
          startIcon={isAssigning ? <CircularProgress size={16} /> : undefined}
        >
          {isAssigning ? 'Assigning...' : 'Assign'}
        </Button>
      </DialogActions>
    </Dialog>
  );
} 