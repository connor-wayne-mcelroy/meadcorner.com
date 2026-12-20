import { Icons } from '@/components/Icons';
import { type CommunityBatch } from '@/api/batches';
import { getResizedUrl } from '@/utils/imageUtils';
import { useToggleCommunityLike } from '@/hooks/useToggleCommunityLike';
import { OwnerBadge } from '@/components/OwnerBadge';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Dimensions, type NativeScrollEvent, type NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

interface CommunityBatchCardProps {
  batch: CommunityBatch;
}

export function CommunityBatchCard({ batch }: CommunityBatchCardProps) {
  const theme = useAppTheme();
  const scrollViewRef = useRef<ScrollView>(null);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [imageLoadingStates, setImageLoadingStates] = useState<Record<number, boolean>>({});
  const [imageErrorStates, setImageErrorStates] = useState<Record<number, boolean>>({});
  const screenWidth = Dimensions.get('window').width;
  const { toggleLike, isPending: likePending } = useToggleCommunityLike(batch.id);
  const liked = batch.viewerHasLiked ?? false;
  const likeCount = batch.likeCount ?? 0;

  const handlePress = () => {
    router.push(`/(app)/community/${batch.id}/recipe`);
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / screenWidth);
    setCurrentPhotoIndex(index);
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
        },
      ]}
    >
      {/* Header with batch name */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Icon
            name={Icons.batch}
            type="material-community"
            size={20}
            color={theme.colors.primary}
            style={styles.batchIcon}
          />
          <AppText style={[styles.batchName, { color: theme.colors.text }]} numberOfLines={1}>
            {batch.name}
          </AppText>
        </View>
        <OwnerBadge owner={batch.owner ?? null} size="sm" style={styles.ownerBadge} />
      </View>

      {/* Description */}
      {batch.description && (
        <View style={styles.descriptionContainer}>
          <AppText style={[styles.description, { color: theme.colors.text }]} numberOfLines={3}>
            {batch.description}
          </AppText>
        </View>
      )}

      {/* Photo Carousel */}
      <View style={[styles.imageContainer, { backgroundColor: theme.colors.subtle }]}>
        {batch.photos.length === 0 ? (
          <View style={[styles.imagePlaceholder, { backgroundColor: theme.colors.faint }]}>
            <Icon name={Icons.photos} type="material" color={theme.colors.muted} size={32} />
          </View>
        ) : (
          <>
            <ScrollView
              ref={scrollViewRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              decelerationRate="fast"
              snapToInterval={screenWidth}
              snapToAlignment="center"
            >
              {batch.photos.map((photo, index) => {
                const photoUrl = getResizedUrl(photo.url, 1080);
                const isLoading = imageLoadingStates[index] ?? true;
                const hasError = imageErrorStates[index] ?? false;

                return (
                  <View key={photo.id} style={[styles.imageSlide, { width: screenWidth }]}>
                    {hasError ? (
                      <View style={[styles.imagePlaceholder, { backgroundColor: theme.colors.faint }]}>
                        <Icon name={Icons.photos} type="material" color={theme.colors.muted} size={32} />
                      </View>
                    ) : (
                      <>
                        {isLoading && (
                          <View style={styles.imageLoader}>
                            <ActivityIndicator size="small" color={theme.colors.primary} />
                          </View>
                        )}
                        <Image
                          source={{ uri: photoUrl }}
                          style={styles.image}
                          contentFit="cover"
                          onLoad={() => {
                            setImageLoadingStates(prev => ({ ...prev, [index]: false }));
                          }}
                          onError={() => {
                            setImageErrorStates(prev => ({ ...prev, [index]: true }));
                            setImageLoadingStates(prev => ({ ...prev, [index]: false }));
                          }}
                          transition={200}
                        />
                      </>
                    )}
                  </View>
                );
              })}
            </ScrollView>
            {/* Pagination Dots */}
            {batch.photos.length > 1 && (
              <View style={styles.paginationContainer}>
                {batch.photos.map((_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.paginationDot,
                      {
                        backgroundColor: index === currentPhotoIndex
                          ? theme.colors.surface
                          : 'rgba(255, 255, 255, 0.5)',
                        width: index === currentPhotoIndex ? 8 : 6,
                        height: index === currentPhotoIndex ? 8 : 6,
                        borderRadius: index === currentPhotoIndex ? 4 : 3,
                      },
                    ]}
                  />
                ))}
              </View>
            )}
          </>
        )}
      </View>

      {/* View Recipe Button + Like */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.viewButton, { backgroundColor: theme.colors.primary }]}
          onPress={handlePress}
          activeOpacity={0.8}
        >
          <AppText style={[styles.viewButtonText, { color: theme.colors.surface }]}>
            Recipe
          </AppText>
          <Icon
            name="arrow-forward"
            type="material"
            size={18}
            color={theme.colors.surface}
            style={styles.viewButtonIcon}
          />
        </TouchableOpacity>
        <Pressable
          onPress={() => toggleLike(!liked)}
          disabled={likePending}
          style={({ pressed }) => [
            styles.likeButton,
            { opacity: pressed ? 0.6 : 1 },
          ]}
          accessibilityLabel={liked ? 'Unlike recipe' : 'Like recipe'}
        >
          <Icon
            name={liked ? 'favorite' : 'favorite-border'}
            type="material"
            size={22}
            color={liked ? theme.colors.error : theme.colors.muted}
          />
          <AppText style={[styles.likeCount, { color: theme.colors.muted }]}>{likeCount}</AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 0,
    borderWidth: 0,
    overflow: 'hidden',
    marginBottom: 0,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  batchIcon: {
    marginRight: 8,
  },
  batchName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  ownerBadge: {
    marginTop: 8,
  },
  imageContainer: {
    width: '100%',
    aspectRatio: 1,
    position: 'relative',
  },
  imageSlide: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageLoader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  paginationContainer: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  paginationDot: {
    marginHorizontal: 2,
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  descriptionContainer: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  buttonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 8,
  },
  viewButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  viewButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  viewButtonIcon: {
    marginLeft: 8,
  },
  likeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 8,
    minWidth: 56,
  },
  likeCount: {
    fontSize: 14,
    fontWeight: '500',
    minWidth: 12,
    textAlign: 'left',
  },
});

