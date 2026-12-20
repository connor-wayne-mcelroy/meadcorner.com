import { useMemo, useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Grid,
  Button,
  Stack,
  Divider,
  Alert,
  IconButton,
  TextField,
  CircularProgress,
  Snackbar,
} from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import EditIcon from '@mui/icons-material/Edit';
import AddLinkIcon from '@mui/icons-material/AddLink';
import { useBatches } from '../batches/useBatches';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import CleaningServicesIcon from '@mui/icons-material/CleaningServices';
import PrintIcon from '@mui/icons-material/Print';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import type { MeadBatch } from '../../api/batches';
import { UploadLabelDialog } from './UploadLabelDialog';
import { printLabels } from '../../api/labels';
import { alpha } from '@mui/material/styles';

function EditLabelDialog({
  batch,
  open,
  onClose,
}: {
  batch: MeadBatch;
  open: boolean;
  onClose: () => void;
}) {
  return <UploadLabelDialog batchId={batch.id} open={open} onClose={onClose} />;
}

// Custom card component that maintains 1:1 aspect ratio for images
function LabelCard({
  batch,
  count,
  onCountChange,
  onEdit,
  onOpen,
}: {
  batch: MeadBatch;
  count: number;
  onCountChange: (value: number) => void;
  onEdit: () => void;
  onOpen: () => void;
}) {
  const MAX_PER_BATCH = 25;

  return (
    <Box
      sx={{
        borderBottom: 1,
        borderColor: 'divider',
        overflow: 'hidden',
        bgcolor: 'background.paper',
        transition: 'all 0.2s ease-in-out',
        '&:hover': {
          bgcolor: 'action.hover',
          borderColor: 'primary.main',
        },
      }}
    >
      {/* 1:1 Aspect Ratio Image Container */}
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          paddingTop: '100%', // Creates 1:1 aspect ratio
          bgcolor: 'grey.100',
          overflow: 'hidden',
          cursor: batch.labelUrl ? 'pointer' : 'default',
          '&:hover .label-actions': {
            opacity: 1,
          },
        }}
        onClick={batch.labelUrl ? onOpen : undefined}
      >
        {batch.labelUrl ? (
          <Box
            component="img"
            src={batch.labelUrl}
            alt={`${batch.name} label`}
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
        ) : (
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Typography variant="body2" color="text.secondary">
              No label
            </Typography>
          </Box>
        )}
        {batch.labelUrl && (
          <Box
            className="label-actions"
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              display: 'flex',
              gap: 0.5,
              opacity: 0,
              transition: 'opacity 0.2s',
            }}
          >
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onOpen();
              }}
              sx={{
                bgcolor: alpha('#000', 0.6),
                color: 'white',
                '&:hover': { bgcolor: alpha('#000', 0.8) },
              }}
            >
              <OpenInNewIcon fontSize="small" />
            </IconButton>
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              sx={{
                bgcolor: alpha('#000', 0.6),
                color: 'white',
                '&:hover': { bgcolor: alpha('#000', 0.8) },
              }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Box>
        )}
      </Box>

      {/* Content */}
      <Box sx={{ p: 2 }}>
        <Typography variant="subtitle1" noWrap title={batch.name} sx={{ mb: 1.5, fontWeight: 500 }}>
          {batch.name}
        </Typography>

        {/* Quantity Controls */}
        <Stack direction="row" alignItems="center" spacing={1}>
          <IconButton
            size="small"
            onClick={() => onCountChange(count - 1)}
            disabled={count <= 0}
            sx={{
              border: '1px solid',
              borderColor: 'divider',
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            <RemoveIcon fontSize="small" />
          </IconButton>
          <TextField
            size="small"
            type="number"
            inputProps={{ min: 0, max: MAX_PER_BATCH }}
            value={count || ''}
            onChange={(e) => onCountChange(Number(e.target.value))}
            sx={{
              width: 80,
              '& .MuiOutlinedInput-root': {
                textAlign: 'center',
              },
            }}
          />
          <IconButton
            size="small"
            onClick={() => onCountChange(count + 1)}
            disabled={count >= MAX_PER_BATCH}
            sx={{
              border: '1px solid',
              borderColor: 'divider',
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            <AddIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Box>
    </Box>
  );
}

function EmptyLabelCard({ batch, onAdd }: { batch: MeadBatch; onAdd: () => void }) {
  return (
    <Box
      sx={{
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        p: 2,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        transition: 'all 0.2s ease-in-out',
        '&:hover': {
          bgcolor: 'action.hover',
          borderColor: 'primary.main',
        },
      }}
    >
      <Typography variant="body1" noWrap title={batch.name} sx={{ flex: 1, mr: 2 }}>
        {batch.name}
      </Typography>
      <Button size="small" variant="outlined" startIcon={<AddLinkIcon />} onClick={onAdd}>
        Add Label
      </Button>
    </Box>
  );
}

export function Labels() {
  const { data, isLoading, error: queryError } = useBatches();
  const batches = useMemo(() => data ?? [], [data]);
  // A failed background refresh keeps the cached list: only report an error
  // when there is nothing to show.
  const error = data ? null : queryError;
  const [selectedForEdit, setSelectedForEdit] = useState<MeadBatch | null>(null);
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const MAX_PER_BATCH = 25;
  const MAX_TOTAL = 100;

  const { withLabels, withoutLabels } = useMemo(() => {
    const withLabels = batches.filter((b) => Boolean(b.labelUrl));
    const withoutLabels = batches.filter((b) => !b.labelUrl);
    return { withLabels, withoutLabels };
  }, [batches]);

  const total = useMemo(
    () => Object.values(counts).reduce((s, n) => s + (Number.isFinite(n) ? n : 0), 0),
    [counts]
  );

  const setCount = (batchId: number, value: number) => {
    setCounts((prev) => ({
      ...prev,
      [batchId]: Math.max(0, Math.min(MAX_PER_BATCH, Math.floor(value || 0))),
    }));
  };

  const clearAll = () => setCounts({});

  const handlePrint = async () => {
    setSubmitError(null);
    setShowSuccess(false);
    const items = withLabels
      .map((b) => ({ batchId: b.id, count: counts[b.id] || 0 }))
      .filter((i) => i.count > 0);
    if (items.length === 0) {
      setSubmitError('Set at least one quantity to print.');
      return;
    }
    if (total > MAX_TOTAL) {
      setSubmitError(
        `You can print up to ${MAX_TOTAL} labels at once. Reduce quantities to continue.`
      );
      return;
    }
    try {
      setIsSubmitting(true);
      const blob = await printLabels(items);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `bottle-labels-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      setShowSuccess(true);
      clearAll();
    } catch (err) {
      setSubmitError(
        err instanceof Error && err.message
          ? err.message
          : 'Failed to generate labels. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error instanceof Error ? error.message : 'Failed to load labels'}
        </Alert>
      )}

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Box
            sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}
          >
            <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
              Labels
            </Typography>
            {withLabels.length > 0 && (
              <Stack direction="row" spacing={1}>
                {total > 0 && (
                  <Button
                    startIcon={<CleaningServicesIcon />}
                    onClick={clearAll}
                    disabled={isSubmitting}
                    sx={{ minWidth: 'auto' }}
                  >
                    Clear
                  </Button>
                )}
                <Button
                  variant="contained"
                  startIcon={
                    isSubmitting ? <CircularProgress size={16} color="inherit" /> : <PrintIcon />
                  }
                  onClick={handlePrint}
                  disabled={isSubmitting || total === 0 || total > MAX_TOTAL}
                >
                  {isSubmitting ? 'Generating...' : `Print ${total > 0 ? `(${total})` : ''}`}
                </Button>
              </Stack>
            )}
          </Box>

          {submitError && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {submitError}
            </Alert>
          )}
          {total > MAX_TOTAL && !submitError && (
            <Alert severity="warning" sx={{ mb: 3 }}>
              You can print up to {MAX_TOTAL} labels at once. Reduce quantities to continue.
            </Alert>
          )}

          {batches.length === 0 ? (
            <Alert severity="info" sx={{ mb: 4 }}>
              You don&apos;t have any batches yet. <strong>Create a batch first</strong> to start
              managing labels.
            </Alert>
          ) : (
            <>
              {withLabels.length === 0 ? (
                <Alert severity="info" sx={{ mb: 4 }}>
                  You don&apos;t have any labels yet. Add a label to a batch below.
                </Alert>
              ) : (
                <Grid container spacing={3} sx={{ mb: 5 }}>
                  {withLabels.map((batch) => (
                    <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={batch.id}>
                      <LabelCard
                        batch={batch}
                        count={counts[batch.id] || 0}
                        onCountChange={(value) => setCount(batch.id, value)}
                        onEdit={() => setSelectedForEdit(batch)}
                        onOpen={() => window.open(batch.labelUrl as string, '_blank')}
                      />
                    </Grid>
                  ))}
                </Grid>
              )}

              {withoutLabels.length > 0 && (
                <>
                  {withLabels.length > 0 && <Divider sx={{ my: 4 }} />}
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{ mb: 3 }}
                  >
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      Batches without labels
                      <Typography
                        component="span"
                        variant="body2"
                        color="text.secondary"
                        sx={{ ml: 1, fontWeight: 400 }}
                      >
                        ({withoutLabels.length})
                      </Typography>
                    </Typography>
                  </Stack>

                  <Stack spacing={1}>
                    {withoutLabels.map((batch) => (
                      <EmptyLabelCard
                        key={batch.id}
                        batch={batch}
                        onAdd={() => setSelectedForEdit(batch)}
                      />
                    ))}
                  </Stack>
                </>
              )}
            </>
          )}
        </>
      )}

      {selectedForEdit && (
        <EditLabelDialog
          batch={selectedForEdit}
          open={Boolean(selectedForEdit)}
          onClose={() => setSelectedForEdit(null)}
        />
      )}

      <Snackbar
        open={showSuccess}
        autoHideDuration={4000}
        onClose={() => setShowSuccess(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" icon={<CheckCircleIcon />} onClose={() => setShowSuccess(false)}>
          Labels PDF generated successfully!
        </Alert>
      </Snackbar>
    </Container>
  );
}
