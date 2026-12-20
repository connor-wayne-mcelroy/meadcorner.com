import { useState, useMemo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemButton,
  Typography,
  Box,
  Chip,
  CircularProgress,
  Alert,
} from '@mui/material';
import { LocalDrink } from '@mui/icons-material';
import { useBatches } from '../pages/batches/useBatches';
import type { MeadBatch } from '../api/batches';

interface BatchSelectorModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (batch: MeadBatch) => void;
  title?: string;
  searchPlaceholder?: string;
}

export function BatchSelectorModal({
  open,
  onClose,
  title = "Select Batch",
  searchPlaceholder = "Search batches...",
  onSelect,
}: BatchSelectorModalProps) {
  // Only load batches while the picker is open: calculators render this modal
  // closed, and an eager load would fire on every calculator visit.
  const { data, isLoading, error: queryError } = useBatches({ enabled: open });
  const batches = useMemo(() => data ?? [], [data]);
  // A failed background refresh keeps the cached list: only report an error
  // when there is nothing to show.
  const error = data ? null : queryError;
  const [searchQuery, setSearchQuery] = useState('');

  const filteredBatches = useMemo(() => {
    if (!batches) return [];

    return batches.filter((batch) =>
      batch.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (batch.description && batch.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [batches, searchQuery]);

  const handleSelect = (batch: MeadBatch) => {
    onSelect(batch);
    onClose();
  };

  const handleClose = () => {
    setSearchQuery('');
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <TextField
          fullWidth
          placeholder={searchPlaceholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          sx={{ mb: 2 }}
        />

        {isLoading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <CircularProgress size={24} />
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error instanceof Error ? error.message : 'Failed to load batches'}
          </Alert>
        )}

        {!isLoading && !error && filteredBatches.length === 0 && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {searchQuery ? 'No batches match your search.' : 'No batches found.'}
          </Alert>
        )}

        {!isLoading && !error && filteredBatches.length > 0 && (
          <List sx={{ maxHeight: 400, overflow: 'auto' }}>
            {filteredBatches.map((batch) => (
              <ListItem key={batch.id} disablePadding>
                <ListItemButton onClick={() => handleSelect(batch)}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%' }}>
                    <LocalDrink color="primary" />
                    <ListItemText
                      primary={batch.name}
                      secondary={
                        <Box>
                          {batch.description && (
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                              {batch.description}
                            </Typography>
                          )}
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Chip
                              label={batch.fermentationCompleted ? 'Complete' : 'Active'}
                              size="small"
                              color={batch.fermentationCompleted ? 'success' : 'primary'}
                              variant="outlined"
                            />
                            <Typography variant="caption" color="text.secondary">
                              Started {new Date(batch.startDate).toLocaleDateString()}
                            </Typography>
                          </Box>
                        </Box>
                      }
                    />
                  </Box>
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>
          Cancel
        </Button>
      </DialogActions>
    </Dialog>
  );
}
