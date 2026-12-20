import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  CircularProgress,
  Container,
  Stack,
  Typography,
} from '@mui/material';
import { ArrowBack, Favorite } from '@mui/icons-material';
import { getPublicProfile } from '../../api/profiles';
import { getResizedUrl } from '../../utils/imageUtils';

export function PublicProfilePage() {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();

  const { data, isLoading, error } = useQuery({
    queryKey: ['public-profile', username],
    queryFn: () => getPublicProfile(username!),
    enabled: !!username,
  });

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error || !data) {
    return (
      <Container maxWidth="sm" sx={{ mt: 6 }}>
        <Alert severity="info">Profile not found.</Alert>
        <Box sx={{ mt: 2 }}>
          <Button startIcon={<ArrowBack />} onClick={() => navigate(-1)}>
            Back
          </Button>
        </Box>
      </Container>
    );
  }

  const { profile, batches } = data;

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', pb: 6 }}>
      <Container maxWidth="md" sx={{ pt: 4 }}>
        <Stack direction="row" spacing={3} alignItems="center" sx={{ mb: 4 }}>
          <Avatar src={profile.avatarUrl ?? undefined} sx={{ width: 96, height: 96, fontSize: 36 }}>
            {(profile.displayName ?? profile.username).charAt(0).toUpperCase()}
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              {profile.displayName ?? `@${profile.username}`}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              @{profile.username}
            </Typography>
            {profile.bio && (
              <Typography variant="body1" sx={{ mt: 1 }}>
                {profile.bio}
              </Typography>
            )}
          </Box>
        </Stack>

        <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
          Public batches ({batches.length})
        </Typography>

        {batches.length === 0 ? (
          <Alert severity="info">This brewer hasn&apos;t shared any batches yet.</Alert>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: {
                xs: 'repeat(1, 1fr)',
                sm: 'repeat(2, 1fr)',
                md: 'repeat(3, 1fr)',
              },
            }}
          >
            {batches.map((b) => {
              // Community-visible batches link to /community/:id; public-only
              // batches link to /share/batch/:id (which is the public surface).
              const to = b.showInCommunity ? `/community/${b.batchId}` : `/share/batch/${b.batchId}`;
              return (
                <Card key={b.batchId} sx={{ display: 'flex', flexDirection: 'column' }}>
                  <CardActionArea component={RouterLink} to={to}>
                    {b.latestPhotoUrl ? (
                      <CardMedia
                        component="img"
                        image={getResizedUrl(b.latestPhotoUrl, 1080)}
                        alt={b.name}
                        sx={{ aspectRatio: '1/1', objectFit: 'cover' }}
                      />
                    ) : (
                      <Box
                        sx={{
                          aspectRatio: '1/1',
                          bgcolor: 'grey.100',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'text.secondary',
                        }}
                      >
                        No photo
                      </Box>
                    )}
                    <CardContent>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }} noWrap>
                        {b.name}
                      </Typography>
                      {b.description && (
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {b.description}
                        </Typography>
                      )}
                      <Stack
                        direction="row"
                        spacing={2}
                        alignItems="center"
                        sx={{ mt: 1, color: 'text.secondary', fontSize: 13 }}
                      >
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <Favorite sx={{ fontSize: 14 }} />
                          <span>{b.likeCount}</span>
                        </Stack>
                      </Stack>
                    </CardContent>
                  </CardActionArea>
                </Card>
              );
            })}
          </Box>
        )}
      </Container>
    </Box>
  );
}

export default PublicProfilePage;
