import {
  Container,
  Alert,
  Typography,
  Box,
  Button,
  CardContent,
  TextField,
  CircularProgress,
  Paper,
  Grid,
} from '@mui/material';
import { Star as StarIcon } from '@mui/icons-material';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTagByTokenPublic } from './useTagByTokenPublic';
import { createReviewPublic } from '../../api/tagsPublic';
import { formatDate } from '../../utils/formatDate';
import { RecentActivity } from '../../components/shared/RecentActivity';
import { RecipeSection } from '../sharebatchview/RecipeSection';
import { GiftHero } from './GiftHero';

export function ScanLandingPage() {
  const { token } = useParams<{ token: string }>();
  const { data: response, error, isLoading } = useTagByTokenPublic(token!);
  const [reviewText, setReviewText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  // Extract tag and batch data from the response structure
  const isAssignedResponse = response?.data && 'tag' in response.data;
  // @ts-expect-error - Union type handling for different API response structures
  const tag = isAssignedResponse ? response.data.tag : response?.data;
  // @ts-expect-error - Union type handling for different API response structures
  const batchDetails = isAssignedResponse ? response.data.batchDetails : null;

  const handleSubmitReview = async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
    }
    
    if (!reviewText.trim() || !token) return;

    setIsSubmitting(true);
    setReviewError(null);

    try {
      await createReviewPublic({
        token,
        reviewText: reviewText.trim(),
      });
      setReviewSuccess(true);
      setReviewText('');
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <CircularProgress size={60} />
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h4" component="h1" gutterBottom>
            🍯 Batch Journal
          </Typography>
          <Alert severity="error" sx={{ mt: 2 }}>
            {error instanceof Error ? error.message : 'An error occurred'}
          </Alert>
        </Paper>
      </Container>
    );
  }

  if (!tag) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h4" component="h1" gutterBottom>
            🍯 Batch Journal
          </Typography>
          <Alert severity="warning" sx={{ mt: 2 }}>
            Label not found
          </Alert>
        </Paper>
      </Container>
    );
  }

  // Check if we have batch details
  const hasFullBatchData = batchDetails;
  const isAssigned = tag?.assignedBatchId !== null;

  return (
    <>
      {/* Gift Hero Header */}
      {isAssigned && hasFullBatchData && (
        <GiftHero
          name={batchDetails.batch.name}
          description={batchDetails.batch.description}
          gallons={batchDetails.batch.gallons}
          startDate={batchDetails.batch.startDate}
          readings={batchDetails.readings}
          unit={{
            id: batchDetails.batch.preferredVolumeUnitId || 0,
            key: batchDetails.batch.unitKey || 'gallons',
            name: batchDetails.batch.unitName || 'Gallons',
            abbreviation: batchDetails.batch.unitAbbreviation || 'gal'
          }}
        />
      )}

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Paper elevation={3} sx={{ overflow: 'hidden', mb: 4 }}>
          <CardContent sx={{ p: 4 }}>
            {isAssigned && hasFullBatchData ? (
              <>
                            {/* Personal Note from Brewer */}
            {tag.personalNote && (
              <Box sx={{ mb: 4, p: 3, backgroundColor: '#f8f9fa', borderRadius: 2, border: '1px solid #e9ecef' }}>
                <Typography variant="h6" gutterBottom sx={{ color: 'primary.main', display: 'flex', alignItems: 'center', gap: 1 }}>
                  💝 A Note from the Brewer
                </Typography>
                <Typography variant="body1" sx={{ fontStyle: 'italic', color: 'text.secondary', lineHeight: 1.6 }}>
                  &ldquo;{tag.personalNote}&rdquo;
                </Typography>
              </Box>
            )}

                {/* Review Section */}
                <Box sx={{ mt: 4 }}>
                  
                  {tag.reviewText ? (
                    /* Show existing review as read-only */
                    <Box sx={{ p: 3, backgroundColor: '#f8f9fa', borderRadius: 2, border: '1px solid #e9ecef' }}>
                      <Typography variant="body1" sx={{ fontStyle: 'italic', color: 'text.secondary', lineHeight: 1.6, mb: 2 }}>
                        &ldquo;{tag.reviewText}&rdquo;
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Reviewed on {formatDate(tag.reviewCreatedAt)}
                      </Typography>
                    </Box>
                  ) : (
                    /* Show review form if no review exists */
                    <Box sx={{ textAlign: 'center', py: 4 }}>
                      <StarIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                      <Typography variant="h6" sx={{ color: 'primary.main', mb: 1 }}>
                        Share Your Experience
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                        Let the brewer know what you think about this mead!
                      </Typography>

                      {reviewSuccess ? (
                        <Alert severity="success" sx={{ mb: 2 }}>
                          Thank you for your review!
                        </Alert>
                      ) : (
                        <Box component="form" onSubmit={handleSubmitReview} sx={{ maxWidth: 500, mx: 'auto' }}>
                          <TextField
                            fullWidth
                            multiline
                            rows={4}
                            placeholder="Share your thoughts about this mead..."
                            value={reviewText}
                            onChange={(e) => setReviewText(e.target.value)}
                            sx={{ mb: 2 }}
                          />

                          {reviewError && (
                            <Alert severity="error" sx={{ mb: 2 }}>
                              {reviewError}
                            </Alert>
                          )}

                          <Button
                            type="submit"
                            variant="contained"
                            disabled={isSubmitting || !reviewText.trim()}
                            startIcon={isSubmitting ? <CircularProgress size={16} /> : undefined}
                            sx={{ minWidth: 140 }}
                          >
                            {isSubmitting ? 'Submitting...' : 'Submit Review'}
                          </Button>
                        </Box>
                      )}
                    </Box>
                  )}
                </Box>
            </>
          ) : (
            /* Unassigned */
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="h5" color="text.secondary" gutterBottom>
                This label hasn&apos;t been assigned to a batch yet.
              </Typography>
              <Typography variant="body1" color="text.secondary">
                The brewer will assign this label when they&apos;re ready to share this batch.
              </Typography>
            </Box>
          )}
        </CardContent>
      </Paper>

      {/* Recipe and Activity Sections */}
      {isAssigned && hasFullBatchData && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12 }}>
            <RecipeSection 
              ingredients={batchDetails.batchIngredients} 
              recipeInstructions={batchDetails.batch.recipeInstructions ?? undefined} 
            />
            <RecentActivity batch={batchDetails} />
          </Grid>
        </Grid>
      )}
    </Container>
    </>
  );
} 