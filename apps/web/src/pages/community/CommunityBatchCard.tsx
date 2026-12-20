import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  Typography,
  Button,
  useTheme,
  CircularProgress,
  IconButton,
} from '@mui/material';
import { ArrowForward, PhotoLibrary, ChevronLeft, ChevronRight } from '@mui/icons-material';
import { Icons } from '../../components/Icons';
import { type CommunityBatch } from '../../api/batches';
import { getResizedUrl } from '../../utils/imageUtils';
import { LikeButton } from '../../components/LikeButton';
import { OwnerBadge } from '../../components/OwnerBadge';
import { useToggleCommunityLike } from './useToggleCommunityLike';

interface CommunityBatchCardProps {
  batch: CommunityBatch;
}

export function CommunityBatchCard({ batch }: CommunityBatchCardProps) {
  const theme = useTheme();
  const navigate = useNavigate();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [imageLoadingStates, setImageLoadingStates] = useState<Record<number, boolean>>({});
  const [imageErrorStates, setImageErrorStates] = useState<Record<number, boolean>>({});

  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const scrollLeft = container.scrollLeft;
    const cardWidth = container.clientWidth;
    const index = Math.round(scrollLeft / cardWidth);
    setCurrentPhotoIndex(index);
  };

  const handlePreviousPhoto = () => {
    if (!scrollContainerRef.current || currentPhotoIndex === 0) return;
    const container = scrollContainerRef.current;
    const cardWidth = container.clientWidth;
    const newIndex = currentPhotoIndex - 1;
    container.scrollTo({
      left: newIndex * cardWidth,
      behavior: 'smooth',
    });
  };

  const handleNextPhoto = () => {
    if (!scrollContainerRef.current || currentPhotoIndex === batch.photos.length - 1) return;
    const container = scrollContainerRef.current;
    const cardWidth = container.clientWidth;
    const newIndex = currentPhotoIndex + 1;
    container.scrollTo({
      left: newIndex * cardWidth,
      behavior: 'smooth',
    });
  };

  const handlePhotoLoad = (index: number) => {
    setImageLoadingStates((prev) => ({ ...prev, [index]: false }));
  };

  const handlePhotoError = (index: number) => {
    setImageErrorStates((prev) => ({ ...prev, [index]: true }));
    setImageLoadingStates((prev) => ({ ...prev, [index]: false }));
  };

  const BatchIcon = Icons.batch;
  const { mutate: toggleLike, isPending: likePending } = useToggleCommunityLike(batch.id);

  return (
    <Card
      sx={{
        borderRadius: 0,
        borderBottom: 1,
        borderColor: 'divider',
        overflow: 'hidden',
        marginBottom: 0,
        backgroundColor: 'transparent',
      }}
    >
      {/* Header with batch name */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          paddingX: 2,
          paddingY: 1.5,
        }}
      >
        <BatchIcon
          sx={{
            fontSize: 20,
            color: theme.palette.primary.main,
            marginRight: 1,
          }}
        />
        <Typography
          variant="h6"
          sx={{
            fontSize: 16,
            fontWeight: 600,
            flex: 1,
            color: theme.palette.text.primary,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {batch.name}
        </Typography>
        <LikeButton
          liked={batch.viewerHasLiked ?? false}
          count={batch.likeCount ?? 0}
          onToggle={(next) => toggleLike(next)}
          disabled={likePending}
        />
      </Box>

      {/* Owner */}
      <Box sx={{ paddingX: 2, pb: 1 }}>
        <OwnerBadge owner={batch.owner ?? null} size="sm" />
      </Box>

      {/* Description */}
      {batch.description && (
        <Box
          sx={{
            paddingX: 2,
            paddingY: 1.25,
          }}
        >
          <Typography
            variant="body2"
            sx={{
              fontSize: 14,
              lineHeight: 1.5,
              color: theme.palette.text.primary,
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {batch.description}
          </Typography>
        </Box>
      )}

      {/* Photo Carousel */}
      <Box
        sx={{
          width: '100%',
          aspectRatio: '1/1',
          backgroundColor: theme.palette.grey[100],
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {batch.photos.length === 0 ? (
          <Box
            sx={{
              width: '100%',
              height: '100%',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: theme.palette.grey[200],
            }}
          >
            <PhotoLibrary
              sx={{
                fontSize: 32,
                color: theme.palette.text.secondary,
              }}
            />
          </Box>
        ) : (
          <>
            <Box
              ref={scrollContainerRef}
              onScroll={handleScroll}
              sx={{
                display: 'flex',
                overflowX: 'auto',
                overflowY: 'hidden',
                scrollSnapType: 'x mandatory',
                scrollBehavior: 'smooth',
                width: '100%',
                height: '100%',
                '&::-webkit-scrollbar': {
                  display: 'none',
                },
                scrollbarWidth: 'none',
              }}
            >
              {batch.photos.map((photo, index) => {
                const photoUrl = getResizedUrl(photo.url, 1080);
                const isLoading = imageLoadingStates[index] ?? true;
                const hasError = imageErrorStates[index] ?? false;

                return (
                  <Box
                    key={photo.id}
                    sx={{
                      minWidth: '100%',
                      width: '100%',
                      height: '100%',
                      position: 'relative',
                      scrollSnapAlign: 'start',
                      flexShrink: 0,
                    }}
                  >
                    {hasError ? (
                      <Box
                        sx={{
                          width: '100%',
                          height: '100%',
                          display: 'flex',
                          justifyContent: 'center',
                          alignItems: 'center',
                          backgroundColor: theme.palette.grey[200],
                        }}
                      >
                        <PhotoLibrary
                          sx={{
                            fontSize: 32,
                            color: theme.palette.text.secondary,
                          }}
                        />
                      </Box>
                    ) : (
                      <>
                        {isLoading && (
                          <Box
                            sx={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              right: 0,
                              bottom: 0,
                              display: 'flex',
                              justifyContent: 'center',
                              alignItems: 'center',
                              zIndex: 1,
                            }}
                          >
                            <CircularProgress size={24} />
                          </Box>
                        )}
                        <Box
                          component="img"
                          src={photoUrl}
                          alt={photo.caption || `Photo ${index + 1} of ${batch.name}`}
                          onLoad={() => handlePhotoLoad(index)}
                          onError={() => handlePhotoError(index)}
                          sx={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                          }}
                        />
                      </>
                    )}
                  </Box>
                );
              })}
            </Box>

            {/* Navigation Chevrons */}
            {batch.photos.length > 1 && (
              <>
                {/* Left Chevron */}
                {currentPhotoIndex > 0 && (
                  <IconButton
                    onClick={handlePreviousPhoto}
                    sx={{
                      position: 'absolute',
                      left: 8,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      backgroundColor: 'rgba(0, 0, 0, 0.5)',
                      color: theme.palette.common.white,
                      zIndex: 2,
                      '&:hover': {
                        backgroundColor: 'rgba(0, 0, 0, 0.7)',
                      },
                      width: 36,
                      height: 36,
                    }}
                  >
                    <ChevronLeft />
                  </IconButton>
                )}

                {/* Right Chevron */}
                {currentPhotoIndex < batch.photos.length - 1 && (
                  <IconButton
                    onClick={handleNextPhoto}
                    sx={{
                      position: 'absolute',
                      right: 8,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      backgroundColor: 'rgba(0, 0, 0, 0.5)',
                      color: theme.palette.common.white,
                      zIndex: 2,
                      '&:hover': {
                        backgroundColor: 'rgba(0, 0, 0, 0.7)',
                      },
                      width: 36,
                      height: 36,
                    }}
                  >
                    <ChevronRight />
                  </IconButton>
                )}
              </>
            )}

            {/* Pagination Dots */}
            {batch.photos.length > 1 && (
              <Box
                sx={{
                  position: 'absolute',
                  bottom: 12,
                  left: 0,
                  right: 0,
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 0.75,
                }}
              >
                {batch.photos.map((_, index) => (
                  <Box
                    key={index}
                    sx={{
                      width: index === currentPhotoIndex ? 8 : 6,
                      height: index === currentPhotoIndex ? 8 : 6,
                      borderRadius: index === currentPhotoIndex ? 4 : 3,
                      backgroundColor:
                        index === currentPhotoIndex
                          ? theme.palette.common.white
                          : 'rgba(255, 255, 255, 0.5)',
                      transition: 'all 0.2s ease',
                    }}
                  />
                ))}
              </Box>
            )}
          </>
        )}
      </Box>

      {/* View Recipe Button */}
      <Box
        sx={{
          paddingX: 2,
          paddingY: 2,
        }}
      >
        <Button
          variant="contained"
          fullWidth
          endIcon={<ArrowForward />}
          onClick={() => {
            navigate(`/community/${batch.id}`);
          }}
          sx={{
            backgroundColor: theme.palette.primary.main,
            color: theme.palette.primary.contrastText,
            paddingY: 1.5,
            borderRadius: 1,
            textTransform: 'none',
            fontSize: 15,
            fontWeight: 600,
            '&:hover': {
              backgroundColor: theme.palette.primary.dark,
            },
          }}
        >
          Recipe
        </Button>
      </Box>
    </Card>
  );
}
