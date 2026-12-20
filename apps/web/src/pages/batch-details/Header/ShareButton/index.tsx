import { useState } from 'react';
import { Button, Snackbar, Alert, Menu, MenuItem, ListItemIcon, ListItemText } from '@mui/material';
import { Share, Visibility, VisibilityOff, ContentCopy } from '@mui/icons-material';
import { useToggleBatchPublicity } from './useToggleBatchPublicity';
import type { MeadBatch } from '../../../../api/batches';

interface ShareButtonProps {
  batch: MeadBatch;
}

export function ShareButton({ batch }: ShareButtonProps) {
  const [showCopiedAlert, setShowCopiedAlert] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  
  const { mutate: togglePublicity } = useToggleBatchPublicity(batch);

  const handleShareClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/share/batch/${batch.id}`;
    navigator.clipboard.writeText(url);
    setShowCopiedAlert(true);
    handleClose();
  };

  const handleTogglePublicity = (isPublic: boolean) => {
    togglePublicity(isPublic);
    handleClose();
  };

  return (
    <>
      <Button
        size="small"
        variant="outlined"
        startIcon={batch.isPublic ? <Visibility /> : <Share />}
        onClick={handleShareClick}
        color={batch.isPublic ? "success" : "primary"}
      >
        {batch.isPublic ? "Shared" : "Share"}
      </Button>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
      >
        {batch.isPublic ? (
          <>
            <MenuItem onClick={handleCopyLink}>
              <ListItemIcon>
                <ContentCopy fontSize="small" />
              </ListItemIcon>
              <ListItemText>Copy Share Link</ListItemText>
            </MenuItem>
            <MenuItem onClick={() => handleTogglePublicity(false)}>
              <ListItemIcon>
                <VisibilityOff fontSize="small" />
              </ListItemIcon>
              <ListItemText>Make Private</ListItemText>
            </MenuItem>
          </>
        ) : (
          <MenuItem onClick={() => handleTogglePublicity(true)}>
            <ListItemIcon>
              <Visibility fontSize="small" />
            </ListItemIcon>
            <ListItemText>Make Public</ListItemText>
          </MenuItem>
        )}
      </Menu>

      <Snackbar
        open={showCopiedAlert}
        autoHideDuration={3000}
        onClose={() => setShowCopiedAlert(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setShowCopiedAlert(false)} severity="success" sx={{ width: '100%' }}>
          Share link copied to clipboard!
        </Alert>
      </Snackbar>
    </>
  );
} 