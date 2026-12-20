import {
  Box,
  Container,
  Typography,
  CircularProgress,
  useTheme,
} from '@mui/material';
import { ErrorOutline, Image as ImageIcon } from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { getCommunityBatches } from '../../api/batches';
import { CommunityBatchCard } from './CommunityBatchCard';
import { SetUpProfileBanner } from '../../components/SetUpProfileBanner';

export function CommunityScreen() {
  const theme = useTheme();
  const { data: batches, isLoading, error } = useQuery({
    queryKey: ['community-batches'],
    queryFn: getCommunityBatches,
  });

  if (error) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
          padding: 3,
          backgroundColor: theme.palette.background.default,
        }}
      >
        <ErrorOutline sx={{ fontSize: 48, color: theme.palette.error.main, mb: 2 }} />
        <Typography
          variant="h6"
          sx={{
            color: theme.palette.error.main,
            textAlign: 'center',
            mb: 1,
          }}
        >
          Failed to load community recipes
        </Typography>
        <Typography
          variant="body2"
          sx={{
            color: theme.palette.text.secondary,
            textAlign: 'center',
          }}
        >
          {error instanceof Error ? error.message : 'Unknown error'}
        </Typography>
      </Box>
    );
  }

  if (isLoading && !batches) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '60vh',
          backgroundColor: theme.palette.background.default,
        }}
      >
        <CircularProgress size={60} />
      </Box>
    );
  }

  const isEmpty = !batches || batches.length === 0;

  return (
    <Box
      sx={{
        backgroundColor: theme.palette.background.default,
        minHeight: '100vh',
        pb: 4,
      }}
    >
      <Container maxWidth="sm" sx={{ py: 2 }}>
        <SetUpProfileBanner />
        {isEmpty ? (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '50vh',
              padding: 3,
            }}
          >
            <ImageIcon sx={{ fontSize: 48, color: theme.palette.text.secondary, mb: 2 }} />
            <Typography
              variant="h6"
              sx={{
                color: theme.palette.text.secondary,
                textAlign: 'center',
                mb: 1,
                fontWeight: 600,
              }}
            >
              No community recipes yet
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: theme.palette.text.secondary,
                textAlign: 'center',
              }}
            >
              Check back soon for shared batches!
            </Typography>
          </Box>
        ) : (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 0,
            }}
          >
            {batches!.map((batch) => (
              <CommunityBatchCard key={`community-batch-${batch.id}`} batch={batch} />
            ))}
          </Box>
        )}
      </Container>
    </Box>
  );
}

export default CommunityScreen;

