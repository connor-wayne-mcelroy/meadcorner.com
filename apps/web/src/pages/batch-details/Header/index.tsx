import { useState } from 'react';
import { Box, Typography, Button, Tooltip } from '@mui/material';
import { ArrowBack as ArrowBackIcon, FavoriteBorder } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { ShareButton } from './ShareButton';
import { ExportCsvButton } from './ExportCsvButton';
import { EditBatchDialog } from './EditBatchDialog';
import type { MeadBatch } from '../../../api/batches';

interface HeaderProps {
  batch: MeadBatch;
}

export function Header({ batch }: HeaderProps) {
  const navigate = useNavigate();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  return (
    <>
      <Box sx={{ mb: 2 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/')}
        >
          Back to Batches
        </Button>
      </Box>

      {/* Batch Header with Controls */}
      {/* Stacks on narrow screens, and the actions wrap, so no control is
          pushed off-screen. */}
      <Box
        sx={{
          mb: 3,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 2,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 'medium', mb: 1 }}>
            {batch.name}
          </Typography>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              columnGap: 4,
              rowGap: 0.5,
              alignItems: 'baseline',
              color: 'text.secondary',
              typography: 'body2',
            }}
          >
            {batch.description && (
              <Box>
                <Typography component="span" sx={{ mr: 1, color: 'text.primary' }}>
                  Description:
                </Typography>
                {batch.description}
              </Box>
            )}
            <Box>
              <Typography component="span" sx={{ mr: 1, color: 'text.primary' }}>
                Started:
              </Typography>
              {dayjs(batch.startDate).format('MMM D, YYYY')}
            </Box>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
          {batch.isPublic && (
            <Tooltip title={`${(batch as MeadBatch & { likeCount?: number }).likeCount ?? 0} ${((batch as MeadBatch & { likeCount?: number }).likeCount ?? 0) === 1 ? 'like' : 'likes'}`}>
              <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: 'text.secondary' }}>
                <FavoriteBorder fontSize="small" />
                <Typography variant="body2">
                  {(batch as MeadBatch & { likeCount?: number }).likeCount ?? 0}
                </Typography>
              </Box>
            </Tooltip>
          )}
          <ExportCsvButton batch={batch} />
          <ShareButton batch={batch} />
          <Button
            size="small"
            variant="contained"
            color="primary"
            onClick={() => setIsEditDialogOpen(true)}
          >
            Edit
          </Button>
        </Box>
      </Box>

      {/* Edit Dialog */}
      <EditBatchDialog
        open={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        batch={batch}
      />
    </>
  );
} 