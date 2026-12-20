import { Icons } from '@/components/Icons';
import { getResizedUrl } from '@/utils/imageUtils';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { Image } from 'expo-image';
import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import type { PhotoItem } from '@/components/Journal/types';

interface PhotoEntryProps {
  item: PhotoItem;
  isLast?: boolean;
  onPress: () => void;
}

export function PhotoEntry({ item, isLast = false, onPress }: PhotoEntryProps) {
  const theme = useAppTheme();
  const [imageError, setImageError] = useState(false);

  return (
    <TouchableOpacity
      style={[
        styles.container, 
        !isLast && [styles.borderBottom, { borderBottomColor: theme.colors.divider }]
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <View style={[styles.photoWrapper, { backgroundColor: theme.colors.subtle }]}>
          {imageError ? (
            <View style={styles.photoPlaceholder}>
              <Icon name={Icons.photos} type="material" color={theme.colors.muted} size={24} />
            </View>
          ) : (
            <Image
              source={{ uri: getResizedUrl(item.url, 256) }}
              style={styles.photo}
              contentFit="cover"
              onError={() => setImageError(true)}
            />
          )}
        </View>
        <View style={styles.details}>
          {item.caption && (
            <AppText style={[styles.caption, { color: theme.colors.text }]} numberOfLines={2}>
              {item.caption}
            </AppText>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  borderBottom: {
    borderBottomWidth: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  photoWrapper: {
    width: 60,
    height: 60,
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 12,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  details: {
    flex: 1,
  },
  caption: {
    fontSize: 16,
    lineHeight: 22,
  },
});

