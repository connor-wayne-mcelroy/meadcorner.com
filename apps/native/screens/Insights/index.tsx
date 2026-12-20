import { refreshInsights } from '@/utils/insightQueries';
import { FavoriteIngredientsSection } from '@/screens/Insights/FavoriteIngredientsSection';
import { FermentationTrendsSection } from '@/screens/Insights/FermentationTrendsSection';
import { OverviewSection } from '@/screens/Insights/OverviewSection';
import { TastingFeedbackSection } from '@/screens/Insights/TastingFeedbackSection';
import { useAppTheme } from '@/theme';
import { useQueryClient } from '@tanstack/react-query';
import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { PhotoActivitySection } from './PhotoActivitySection';

export function InsightsScreen() {
  const theme = useAppTheme();
  const client = useQueryClient();
  const [refreshing, setRefreshing] = React.useState(false);
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshInsights(client);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          colors={[theme.colors.primary]}
          tintColor={theme.colors.primary}
        />
      }
    >
      {/* Overview Section */}
      <OverviewSection />

      {/* Fermentation Trends Section */}
      <FermentationTrendsSection />

      {/* Favorite Ingredients Section */}
      <FavoriteIngredientsSection />

      {/* Tasting Feedback Section */}
      <TastingFeedbackSection />

      {/* Photo Activity Section */}
      <PhotoActivitySection />

      {/* Bottom Spacing */}
      <View style={styles.bottomSpacing} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  bottomSpacing: {
    height: 20,
  },
});
