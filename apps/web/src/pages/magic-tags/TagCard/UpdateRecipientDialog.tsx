import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  CircularProgress,
} from '@mui/material';
import { useState } from 'react';
import { updateRecipientInfo } from '../../../api/tags';
import type { UpdateRecipientInfoRequest } from '../../../schemas/tags';

interface UpdateRecipientDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tagToken: string;
  currentRecipientName?: string | null;
  currentPersonalNote?: string | null;
}

export function UpdateRecipientDialog({
  open,
  onClose,
  onSuccess,
  tagToken,
  currentRecipientName,
  currentPersonalNote,
}: UpdateRecipientDialogProps) {
  const [recipientName, setRecipientName] = useState(currentRecipientName || '');
  const [personalNote, setPersonalNote] = useState(currentPersonalNote || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError(null);

    try {
      const payload: UpdateRecipientInfoRequest = {};
      if (recipientName.trim()) {
        payload.recipientName = recipientName.trim();
      } else {
        payload.recipientName = null;
      }
      if (personalNote.trim()) {
        payload.personalNote = personalNote.trim();
      } else {
        payload.personalNote = null;
      }

      await updateRecipientInfo(tagToken, payload);
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update recipient info');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setRecipientName(currentRecipientName || '');
      setPersonalNote(currentPersonalNote || '');
      setError(null);
      onClose();
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Update Recipient Information</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Add the name of the person you&apos;re giving this bottle to and a personal note they&apos;ll see when they scan the QR code.
        </Typography>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="Recipient Name"
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
            placeholder="Who are you giving this bottle to?"
            fullWidth
            helperText="Optional: Track who has this bottle"
          />

          <TextField
            label="Personal Note"
            value={personalNote}
            onChange={(e) => setPersonalNote(e.target.value)}
            placeholder="Add a personal message for the recipient..."
            multiline
            rows={4}
            fullWidth
            helperText="Optional: This note will be visible when they scan the QR code"
          />

          {error && (
            <Typography variant="body2" color="error" sx={{ mt: 1 }}>
              {error}
            </Typography>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={isSubmitting}
          startIcon={isSubmitting ? <CircularProgress size={16} /> : undefined}
        >
          {isSubmitting ? 'Updating...' : 'Update'}
        </Button>
      </DialogActions>
    </Dialog>
  );
} 