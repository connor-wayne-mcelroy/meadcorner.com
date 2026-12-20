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
} from '@mui/material';
import { CheckCircle as CheckCircleIcon, Cancel as CancelIcon } from '@mui/icons-material';

interface ResetTagDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting?: boolean;
}

export function ResetTagDialog({ open, onClose, onConfirm, isSubmitting = false }: ResetTagDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Reset Tag</DialogTitle>
      <DialogContent>
        <Typography variant="body1" paragraph>
          This will permanently remove the batch assignment and delete any existing data collected from this tag. The QR code will no longer work when scanned.
        </Typography>

        <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
          <Box sx={{ flex: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <CheckCircleIcon sx={{ color: 'success.main', mr: 1 }} />
              <Typography variant="h6" color="success.main">
                DO Reset
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              • You opened your own bottle and want to reuse the tag on a different bottle
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • You made a mistake and assigned the wrong batch
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • You want to test the system with a different batch
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • The bottle was lost or broken
            </Typography>
          </Box>

          <Box sx={{ flex: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <CancelIcon sx={{ color: 'error.main', mr: 1 }} />
              <Typography variant="h6" color="error.main">
                DON&apos;T Reset
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              • Someone else still has the bottle with this tag
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • The tag has collected data you want to keep
            </Typography>
                         <Typography variant="body2" color="text.secondary">
               • You&apos;re unsure who has the bottle
             </Typography>
             <Typography variant="body2" color="text.secondary">
               • You want to track this specific bottle&apos;s journey
             </Typography>
          </Box>
        </Box>

        <Alert severity="warning">
          This action cannot be undone. Make sure you really want to reset this tag.
        </Alert>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          onClick={onConfirm}
          color="error"
          variant="contained"
          disabled={isSubmitting}
          startIcon={isSubmitting ? <CircularProgress size={16} /> : undefined}
        >
          {isSubmitting ? 'Resetting...' : 'Reset Tag'}
        </Button>
      </DialogActions>
    </Dialog>
  );
} 