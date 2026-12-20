import { useParams } from 'react-router-dom';
import { Box, Container, Typography, Alert, CircularProgress, Grid, Stack } from '@mui/material';
import { BatchHero } from './BatchHero';
import { RecipeSection } from './RecipeSection';
import { RecentActivity } from '../../components/shared/RecentActivity';
import { Footer } from './Footer';
import { usePublicBatch } from '../../hooks/usePublicBatch';
import { ImportPublicBatchButton } from './ImportPublicBatchButton';
import { LikeButton } from '../../components/LikeButton';
import { useToggleBatchLike } from './useToggleBatchLike';
import { BatchComments } from '../../components/BatchComments';
import type { BatchIngredient } from '../../api/batchIngredients';

export function ShareBatchView() {
  const { id } = useParams<{ id: string }>();
  const batchQuery = usePublicBatch(id);
  const internalBatchId = batchQuery?.data?.batch.id;
  const { mutate: toggleLike, isPending: likePending } = useToggleBatchLike(id, internalBatchId);

  if (!batchQuery) {
    return (
      <Box textAlign="center" sx={{ py: 4 }}>
        <Typography variant="h6" gutterBottom>
          Batch Journal
        </Typography>
        <Typography variant="h4" gutterBottom>
          Public Batch Log
        </Typography>
        <Alert severity="info" sx={{ mt: 4 }}>
          This batch is no longer shared.
        </Alert>
        <Box sx={{ mt: 8 }}>
          <Typography variant="caption" color="text.secondary">
            Made with Batch Journal
          </Typography>
        </Box>
      </Box>
    );
  }

  const { data: batch, isLoading, error } = batchQuery;

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error || !batch) {
    return (
      <Box textAlign="center" sx={{ py: 4 }}>
        <Typography variant="h6" gutterBottom>
          Batch Journal
        </Typography>
        <Typography variant="h4" gutterBottom>
          Public Batch Log
        </Typography>
        <Alert severity="info" sx={{ mt: 4 }}>
          This batch is no longer shared.
        </Alert>
        <Box sx={{ mt: 8 }}>
          <Typography variant="caption" color="text.secondary">
            Made with Batch Journal
          </Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100vw', bgcolor: 'background.default', minHeight: '100vh', pb: 4 }}>
      <BatchHero
        name={batch.batch.name}
        description={batch.batch.description}
        gallons={batch.batch.gallons}
        startDate={batch.batch.startDate}
        readings={batch.readings.map((r) => ({ ...r, date: r.readingDate }))}
        owner={
          (
            batch as {
              owner?: {
                username: string;
                displayName: string | null;
                avatarUrl: string | null;
              } | null;
            }
          ).owner ?? null
        }
        unit={{
          id: batch.batch.preferredVolumeUnitId || 0,
          key: batch.batch.unitKey || 'gallons',
          name: batch.batch.unitName || 'Gallons',
          abbreviation: batch.batch.unitAbbreviation || 'gal',
        }}
        rightAction={
          id ? (
            <Stack direction="row" spacing={1} alignItems="center">
              <LikeButton
                liked={(batch as { viewerHasLiked?: boolean }).viewerHasLiked ?? false}
                count={batch.batch.likeCount ?? 0}
                onToggle={(next) => toggleLike(next)}
                disabled={likePending}
              />
              <ImportPublicBatchButton publicBatchId={id} />
            </Stack>
          ) : undefined
        }
      />

      <Container maxWidth="lg" sx={{ mt: { xs: 2, md: 4 } }}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12 }}>
            <RecipeSection
              ingredients={batch.batchIngredients as BatchIngredient[]}
              recipeInstructions={batch.batch.recipeInstructions ?? undefined}
            />
            <RecentActivity batch={batch} />
            <BatchComments batchId={batch.batch.id} />
          </Grid>
        </Grid>
      </Container>

      <Footer />
    </Box>
  );
}
