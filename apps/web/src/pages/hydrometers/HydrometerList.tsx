import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import { Sensors } from '@mui/icons-material';
import type { Hydrometer } from '../../api/hydrometers';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useErrorSnackbar } from '../../hooks/useErrorSnackbar';
import { HydrometerCard } from './HydrometerCard';
import {
  useArchiveHydrometer,
  useHydrometers,
  useRenameHydrometer,
  useRestoreHydrometer,
} from './useHydrometers';

const NAME_MAX = 50;

function RenameDialog({
  hydrometer,
  onClose,
}: {
  hydrometer: Hydrometer | null;
  onClose: () => void;
}) {
  const rename = useRenameHydrometer();
  const [name, setName] = useState('');
  const trimmed = name.trim();

  return (
    <Dialog
      open={hydrometer !== null}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ transition: { onEnter: () => setName(hydrometer?.name ?? '') } }}
    >
      <DialogTitle>Rename hydrometer</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          margin="dense"
          label="Name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          slotProps={{ htmlInput: { maxLength: NAME_MAX } }}
          helperText={`${name.length}/${NAME_MAX}`}
        />
        {rename.isError && <Alert severity="error">{rename.error.message}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={rename.isPending}>
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={!trimmed || rename.isPending || !hydrometer}
          onClick={() =>
            hydrometer &&
            rename.mutate({ id: hydrometer.id, name: trimmed }, { onSuccess: onClose })
          }
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function HydrometerList() {
  const { data: hydrometers, isPending, error } = useHydrometers();
  const archive = useArchiveHydrometer();
  const restore = useRestoreHydrometer();
  const { showError, ErrorSnackbar } = useErrorSnackbar();
  const [renaming, setRenaming] = useState<Hydrometer | null>(null);
  const [archiving, setArchiving] = useState<Hydrometer | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const active = hydrometers?.filter((h) => !h.archivedAt) ?? [];
  const archived = hydrometers?.filter((h) => h.archivedAt) ?? [];

  const handleRestore = (hydrometer: Hydrometer) => {
    restore.mutate(hydrometer.id, { onError: (err) => showError(err.message) });
  };

  const cardProps = {
    onRename: setRenaming,
    onArchive: setArchiving,
    onRestore: handleRestore,
  };

  return (
    <Paper
      component="section"
      square
      sx={{ py: 3, borderBottom: 1, borderColor: 'divider', bgcolor: 'transparent' }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Sensors sx={{ mr: 2, fontSize: 28, color: 'primary.main' }} />
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Your hydrometers
        </Typography>
      </Box>

      {isPending && (
        <Box sx={{ display: 'flex', alignItems: 'center', py: 2 }}>
          <CircularProgress size={24} sx={{ mr: 2 }} />
          <Typography>Loading hydrometers…</Typography>
        </Box>
      )}

      {error && (
        <Alert severity="error">
          Couldn&apos;t load your hydrometers. Try refreshing the page.
        </Alert>
      )}

      {hydrometers && hydrometers.length === 0 && (
        <Box sx={{ display: 'flex', alignItems: 'center', py: 2, color: 'text.secondary' }}>
          <CircularProgress size={18} sx={{ mr: 2 }} color="inherit" />
          <Typography>
            Waiting for your first reading. Your hydrometer appears here as soon as it sends one.
          </Typography>
        </Box>
      )}

      {hydrometers && hydrometers.length > 0 && active.length === 0 && (
        <Typography color="text.secondary" sx={{ py: 1 }}>
          All your hydrometers are archived. Restore one below, or a new device appears here when it
          first reports.
        </Typography>
      )}

      {active.map((hydrometer) => (
        <HydrometerCard key={hydrometer.id} hydrometer={hydrometer} {...cardProps} />
      ))}

      {archived.length > 0 && (
        <>
          <Button size="small" onClick={() => setShowArchived((open) => !open)}>
            {showArchived ? 'Hide' : 'Show'} archived ({archived.length})
          </Button>
          <Collapse in={showArchived}>
            <Box sx={{ mt: 2 }}>
              {archived.map((hydrometer) => (
                <HydrometerCard key={hydrometer.id} hydrometer={hydrometer} {...cardProps} />
              ))}
            </Box>
          </Collapse>
        </>
      )}

      <RenameDialog hydrometer={renaming} onClose={() => setRenaming(null)} />

      <ConfirmDialog
        open={archiving !== null}
        title={`Archive ${archiving?.name ?? 'hydrometer'}?`}
        description="It stops feeding any batch, and new readings from it are ignored. Its history stays, and you can restore it any time."
        confirmText="Archive"
        isSubmitting={archive.isPending}
        onClose={() => setArchiving(null)}
        onConfirm={() =>
          archiving &&
          archive.mutate(archiving.id, {
            onError: (err) => showError(err.message),
            onSettled: () => setArchiving(null),
          })
        }
      />

      {ErrorSnackbar}
    </Paper>
  );
}
