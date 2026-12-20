import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Link,
  Radio,
  RadioGroup,
  Typography,
} from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers';
import dayjs, { type Dayjs } from 'dayjs';
import { Link as RouterLink } from 'react-router-dom';
import { ConfirmDialog } from '../../../../components/ConfirmDialog';
import { useHydrometers } from '../../../hydrometers/useHydrometers';
import { useAttachHydrometer, useBackfillPreview } from './useBatchHydrometers';

// The API keeps unattached readings for 30 days; stay a little inside that.
const BACKFILL_WINDOW_DAYS = 29;

interface Props {
  open: boolean;
  onClose: () => void;
  batch: { id: number; name: string; startDate: string };
}

function defaultBackfillStart(batchStart: string): Dayjs {
  const earliest = dayjs().subtract(BACKFILL_WINDOW_DAYS, 'day');
  const start = dayjs(batchStart);
  return start.isAfter(earliest) ? start : earliest;
}

export function ConnectHydrometerDialog({ open, onClose, batch }: Props) {
  const { data: hydrometers, isPending } = useHydrometers();
  const attach = useAttachHydrometer();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [confirmingMove, setConfirmingMove] = useState(false);
  const [includeEarlier, setIncludeEarlier] = useState(false);
  const [backfillFrom, setBackfillFrom] = useState<Dayjs | null>(() => defaultBackfillStart(batch.startDate));

  const active = useMemo(() => hydrometers?.filter((h) => !h.archivedAt) ?? [], [hydrometers]);
  const selected = active.find((h) => h.id === selectedId) ?? null;
  // A hydrometer feeding another batch can't bring earlier readings along:
  // they belong to that batch, and the API refuses the overlap.
  const canBackfill = selected !== null && selected.currentAttachment === null;
  const wantsBackfill = includeEarlier && canBackfill;
  const backfillIso = wantsBackfill && backfillFrom?.isValid() ? backfillFrom.toISOString() : null;
  const preview = useBackfillPreview(wantsBackfill ? selectedId : null, backfillIso);

  const reset = () => {
    setSelectedId(null);
    setIncludeEarlier(false);
    setBackfillFrom(defaultBackfillStart(batch.startDate));
    attach.reset();
  };

  const close = () => {
    reset();
    onClose();
  };

  const connect = () =>
    selected &&
    attach.mutate(
      { hydrometerId: selected.id, batchId: batch.id, backfillFrom: wantsBackfill ? backfillIso ?? undefined : undefined },
      { onSuccess: close },
    );

  const canAttach = selected !== null
    && !attach.isPending
    && (!wantsBackfill || (preview.isSuccess && backfillIso !== null));

  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth>
      <DialogTitle>Connect a hydrometer to {batch.name}</DialogTitle>
      <DialogContent>
        {isPending && <CircularProgress size={24} />}

        {!isPending && active.length === 0 && (
          // Archived devices ignore readings, so they can't be connected until restored.
          hydrometers && hydrometers.length > 0 ? (
            <Typography>
              All your hydrometers are archived.{' '}
              <Link component={RouterLink} to="/hydrometers">Restore one</Link> to connect it here.
            </Typography>
          ) : (
            <Typography>
              You don&apos;t have any hydrometers yet.{' '}
              <Link component={RouterLink} to="/hydrometers">Set one up</Link> and it appears here once it reports.
            </Typography>
          )
        )}

        {active.length > 0 && (
          <>
            <RadioGroup value={selectedId ?? ''} onChange={(event) => setSelectedId(Number(event.target.value))}>
              {active.map((h) => {
                const elsewhere = h.currentAttachment && h.currentAttachment.batchId !== batch.id ? h.currentAttachment : null;
                const here = h.currentAttachment?.batchId === batch.id;
                return (
                  <FormControlLabel
                    key={h.id}
                    value={h.id}
                    disabled={here}
                    control={<Radio />}
                    label={
                      <Box>
                        <Typography>{h.name}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {here
                            ? 'Already feeding this batch'
                            : elsewhere
                              ? `Currently feeding ${elsewhere.batchName}; connecting moves it here`
                              : h.lastReadingAt
                                ? `Last reading ${dayjs(h.lastReadingAt).fromNow()}`
                                : 'No readings yet'}
                        </Typography>
                      </Box>
                    }
                    sx={{ alignItems: 'flex-start', mb: 1, '& .MuiRadio-root': { pt: 0.5 } }}
                  />
                );
              })}
            </RadioGroup>

            {canBackfill && (
              <Box sx={{ mt: 2 }}>
                <FormControlLabel
                  control={<Checkbox checked={includeEarlier} onChange={(event) => setIncludeEarlier(event.target.checked)} />}
                  label="Also add readings it sent before now"
                />
                {includeEarlier && (
                  <Box sx={{ mt: 1 }}>
                    <DateTimePicker
                      label="Starting from"
                      value={backfillFrom}
                      onChange={setBackfillFrom}
                      minDateTime={dayjs().subtract(BACKFILL_WINDOW_DAYS, 'day')}
                      maxDateTime={dayjs()}
                      slotProps={{ textField: { size: 'small', fullWidth: true } }}
                    />
                    <Box sx={{ mt: 1, minHeight: 24 }}>
                      {preview.isFetching && <Typography variant="body2" color="text.secondary">Checking…</Typography>}
                      {!preview.isFetching && preview.isError && (
                        <Alert severity="warning" sx={{ py: 0 }}>{preview.error.message}</Alert>
                      )}
                      {!preview.isFetching && preview.isSuccess && (
                        <Typography variant="body2" color="text.secondary">
                          {preview.data.readingCount === 0
                            ? 'No earlier unattached readings in that range.'
                            : `Adds ${preview.data.readingCount} reading${preview.data.readingCount === 1 ? '' : 's'} from ${dayjs(preview.data.firstRecordedAt).format('MMM D, h:mm A')} to ${dayjs(preview.data.lastRecordedAt).format('MMM D, h:mm A')}.`}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                )}
              </Box>
            )}

            {attach.isError && <Alert severity="error" sx={{ mt: 2 }}>{attach.error.message}</Alert>}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={close} disabled={attach.isPending}>Cancel</Button>
        {active.length > 0 && (
          <Button
            variant="contained"
            disabled={!canAttach}
            onClick={() => (selected?.currentAttachment ? setConfirmingMove(true) : connect())}
          >
            Connect
          </Button>
        )}
      </DialogActions>
      {/* Moving ends the other batch's feed, so it takes a second tap. */}
      <ConfirmDialog
        open={confirmingMove && selected?.currentAttachment != null}
        title={`Move ${selected?.name ?? 'hydrometer'} to ${batch.name}?`}
        description={`It stops recording to ${selected?.currentAttachment?.batchName ?? 'its current batch'}. Readings it already recorded stay there.`}
        confirmText="Move"
        isSubmitting={attach.isPending}
        onClose={() => setConfirmingMove(false)}
        onConfirm={() => {
          setConfirmingMove(false);
          connect();
        }}
      />
    </Dialog>
  );
}
