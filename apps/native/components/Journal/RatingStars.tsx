import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface RatingStarsProps {
  rating: number;
  onRatingChange?: (rating: number) => void;
  max?: number;
  size?: number;
}

export function RatingStars({
  rating,
  onRatingChange,
  max = 5,
  size = 20,
}: RatingStarsProps) {
  const theme = useAppTheme();
  
  return (
    <View style={styles.stars}>
      {Array.from({ length: max }).map((_, index) => {
        const iconName = index < rating ? 'star' : 'star-border';
        if (onRatingChange) {
          return (
            <TouchableOpacity
              key={index}
              onPress={() => {
                const newRating = index + 1 === rating ? 0 : index + 1;
                onRatingChange(newRating);
              }}
            >
              <Icon
                name={iconName}
                type="material"
                color={theme.colors.primary}
                size={size}
              />
            </TouchableOpacity>
          );
        }
        return (
          <Icon
            key={index}
            name={iconName}
            type="material"
            color={theme.colors.primary}
            size={size}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stars: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

