import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
  Tooltip,
  Typography,
} from '@mui/material';
import { Add, DeleteOutline, EditOutlined } from '@mui/icons-material';
import type { Reminder } from '../../../api/reminders';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { ReminderDialog } from './ReminderDialog';
import { dueLabel, isOverdue } from './reminderDates';
import { useDeleteReminder, useReminders, useUpdateReminder } from './useReminders';

interface NextUpProps {
  batchId: number;
}

// Compact list of a batch's open reminders, soonest first, with done ones
// tucked behind a toggle.
export function NextUp({ batchId }: NextUpProps) {
  const { data: reminders = [], isLoading, error } = useReminders(batchId);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Reminder | undefined>();
  const [deleting, setDeleting] = useState<Reminder | undefined>();
  const [showDone, setShowDone] = useState(false);

  const updateMutation = useUpdateReminder(batchId);
  const deleteMutation = useDeleteReminder(batchId);

  const open = reminders.filter((r) => !r.isComplete);
  const done = reminders.filter((r) => r.isComplete);

  const openDialog = (reminder?: Reminder) => {
    setEditing(reminder);
    setDialogOpen(true);
  };

  const renderRow = (reminder: Reminder) => {
    const overdue = !reminder.isComplete && isOverdue(reminder.remindDate);
    return (
      <ListItem
        key={reminder.id}
        disableGutters
        dense
        secondaryAction={
          <Box>
            <Tooltip title="Edit">
              <IconButton
                size="small"
                aria-label={`Edit ${reminder.message}`}
                onClick={() => openDialog(reminder)}
              >
                <EditOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Delete">
              <IconButton
                size="small"
                aria-label={`Delete ${reminder.message}`}
                onClick={() => setDeleting(reminder)}
              >
                <DeleteOutline fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        }
        sx={{ pr: 10 }}
      >
        <ListItemIcon sx={{ minWidth: 40 }}>
          <Checkbox
            edge="start"
            checked={reminder.isComplete}
            disabled={updateMutation.isPending}
            onChange={(e) =>
              updateMutation.mutate({ id: reminder.id, data: { isComplete: e.target.checked } })
            }
            slotProps={{
              input: {
                'aria-label': `Mark ${reminder.message} ${reminder.isComplete ? 'not done' : 'done'}`,
              },
            }}
          />
        </ListItemIcon>
        <ListItemText
          primary={reminder.message}
          secondary={reminder.isComplete ? 'Done' : dueLabel(reminder.remindDate)}
          slotProps={{
            primary: {
              sx: reminder.isComplete
                ? { textDecoration: 'line-through', color: 'text.secondary' }
                : undefined,
            },
            secondary: {
              color: overdue ? 'error' : 'text.secondary',
              sx: overdue ? { fontWeight: 600 } : undefined,
            },
          }}
        />
      </ListItem>
    );
  };

  return (
    <Paper
      square
      sx={{
        mb: 1,
        py: 1.5,
        bgcolor: 'transparent',
        borderBlock: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
          Next up
        </Typography>
        <Button size="small" startIcon={<Add />} onClick={() => openDialog()}>
          Add reminder
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error.message}
        </Alert>
      )}
      {updateMutation.error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {updateMutation.error.message}
        </Alert>
      )}

      {!isLoading && !error && open.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ py: 0.5 }}>
          Nothing scheduled. Add a reminder to rack, check gravity or bottle.
        </Typography>
      )}

      {open.length > 0 && (
        <List dense disablePadding>
          {open.map(renderRow)}
        </List>
      )}

      {done.length > 0 && (
        <>
          <Button
            size="small"
            color="inherit"
            onClick={() => setShowDone((v) => !v)}
            sx={{ mt: 0.5, color: 'text.secondary' }}
          >
            {showDone ? 'Hide done' : `Show done (${done.length})`}
          </Button>
          {showDone && (
            <List dense disablePadding>
              {done.map(renderRow)}
            </List>
          )}
        </>
      )}

      <ReminderDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        batchId={batchId}
        reminder={editing}
      />

      <ConfirmDialog
        open={!!deleting}
        title="Delete reminder"
        description={deleting ? `Delete "${deleting.message}"? This can't be undone.` : undefined}
        onClose={() => {
          deleteMutation.reset();
          setDeleting(undefined);
        }}
        // Close either way so a failure shows in the card, not behind the dialog.
        onConfirm={() =>
          deleting &&
          deleteMutation.mutate(deleting.id, { onSettled: () => setDeleting(undefined) })
        }
        isSubmitting={deleteMutation.isPending}
      />
      {deleteMutation.error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {deleteMutation.error.message}
        </Alert>
      )}
    </Paper>
  );
}
