import { Box, Button, Card, CardContent, Chip, IconButton, Typography } from '@mui/material';
import {
  OpenInNew as OpenInNewIcon,
  Refresh as RefreshIcon,
  Assignment as AssignmentIcon,
} from '@mui/icons-material';
import { useState } from 'react';
import { formatDate } from '../../../utils/formatDate';
import { resetTag } from '../../../api/tags';
import { AssignTagDialog } from './AssignTagDialog';
import { ResetTagDialog } from './ResetTagDialog';
import { UpdateRecipientDialog } from './UpdateRecipientDialog';
import type { TagWithBatch } from '../../../schemas/tags';

interface TagCardProps {
  tag: TagWithBatch;
  onRefetch: () => void;
}

export function TagCard({ tag, onRefetch }: TagCardProps) {
  // Assign dialog state
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);

  // Reset dialog state
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Recipient dialog state
  const [recipientDialogOpen, setRecipientDialogOpen] = useState(false);

  const handleAssignTag = () => {
    setAssignDialogOpen(true);
  };

  const handleAssignSuccess = () => {
    setAssignDialogOpen(false);
    onRefetch();
  };

  const handleResetTag = () => {
    setResetDialogOpen(true);
  };

  const handleResetConfirm = async () => {
    setIsResetting(true);
    try {
      await resetTag({ token: tag.token });
      setResetDialogOpen(false);
      onRefetch();
    } catch (error) {
      console.error('Failed to reset tag:', error);
    } finally {
      setIsResetting(false);
    }
  };

  const handleUpdateRecipient = () => {
    setRecipientDialogOpen(true);
  };

  const handleRecipientUpdateSuccess = () => {
    setRecipientDialogOpen(false);
    onRefetch();
  };

  return (
    <>
      <Card
        sx={{
          height: '100%',
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <CardContent>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              mb: 1,
            }}
          >
            <Typography variant="h6" component="h3" sx={{ fontFamily: 'monospace' }}>
              {tag.token.substring(0, 8)}
            </Typography>
            <Chip
              label={tag.assignedBatchId ? 'Assigned' : 'Unassigned'}
              size="small"
              color={tag.assignedBatchId ? 'success' : 'default'}
            />
          </Box>

          {tag.batch && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {tag.batch.name}
            </Typography>
          )}

          {/* Recipient Information */}
          {tag.recipientName && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 'bold' }}>
                👤 {tag.recipientName}
              </Typography>
              {tag.personalNote && (
                <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                  &ldquo;{tag.personalNote}&rdquo;
                </Typography>
              )}
            </Box>
          )}
          {!tag.recipientName && tag.assignedBatchId && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                No recipient assigned
              </Typography>
            </Box>
          )}

          {tag.reviewText && (
            <Box sx={{ mt: 2, p: 2, backgroundColor: '#f8f9fa', borderRadius: 1 }}>
              <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
                &ldquo;💬 {tag.reviewText}&rdquo;
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                Reviewed {formatDate(tag.reviewCreatedAt)}
              </Typography>
            </Box>
          )}

          <Typography variant="caption" color="text.secondary" display="block">
            Created {formatDate(tag.createdAt)}
          </Typography>

          {tag.assignedAt && (
            <Typography variant="caption" color="text.secondary" display="block">
              Assigned {formatDate(tag.assignedAt)}
            </Typography>
          )}
        </CardContent>

        <Box sx={{ p: 2, pt: 0 }}>
          {tag.assignedBatchId ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Button
                size="small"
                variant="contained"
                onClick={handleUpdateRecipient}
                sx={{ fontSize: '0.75rem' }}
              >
                {tag.recipientName ? 'Update Recipient' : 'Add Recipient'}
              </Button>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  size="small"
                  variant="outlined"
                  sx={{ flex: 1 }}
                  onClick={() => window.open(`/scan/${tag.token}`, '_blank')}
                  startIcon={<OpenInNewIcon />}
                >
                  Preview
                </Button>
                <IconButton size="small" onClick={handleResetTag} sx={{ color: 'error.main' }}>
                  <RefreshIcon />
                </IconButton>
              </Box>
            </Box>
          ) : (
            <Button
              size="small"
              variant="contained"
              fullWidth
              startIcon={<AssignmentIcon />}
              onClick={handleAssignTag}
            >
              Assign
            </Button>
          )}
        </Box>
      </Card>

      {/* Assign Tag Dialog */}
      <AssignTagDialog
        open={assignDialogOpen}
        onClose={() => setAssignDialogOpen(false)}
        tagToken={tag.token}
        onSuccess={handleAssignSuccess}
      />

      {/* Reset Tag Confirmation Dialog */}
      <ResetTagDialog
        open={resetDialogOpen}
        onClose={() => setResetDialogOpen(false)}
        onConfirm={handleResetConfirm}
        isSubmitting={isResetting}
      />

      {/* Update Recipient Dialog */}
      <UpdateRecipientDialog
        open={recipientDialogOpen}
        onClose={() => setRecipientDialogOpen(false)}
        onSuccess={handleRecipientUpdateSuccess}
        tagToken={tag.token}
        currentRecipientName={tag.recipientName}
        currentPersonalNote={tag.personalNote}
      />
    </>
  );
}
