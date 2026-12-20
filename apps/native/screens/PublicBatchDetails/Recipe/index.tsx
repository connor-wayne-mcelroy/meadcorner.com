import { refreshInsights } from '@/utils/insightQueries';
import { importPublicBatch } from '@/api/batches';
import { usePublicBatch } from '@/hooks/usePublicBatch';
import { useToggleBatchLike } from '@/hooks/useToggleBatchLike';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { Icon } from '@/components/ui/Icon';
import { ActionButton } from '@/components/ui/Actions';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { usePublicBatchId } from '../hooks/usePublicBatchId';
import { PublicIngredientsSection } from './PublicIngredientsSection';
import { PublicRecipeInstructionsSection } from './PublicRecipeInstructionsSection';

export function PublicBatchRecipe() {
  const theme = useAppTheme();
  const publicBatchId = usePublicBatchId();
  const { data: publicBatch, isLoading, error } = usePublicBatch(publicBatchId);
  const queryClient = useQueryClient();
  const { toggleLike, isPending: likePending } = useToggleBatchLike(publicBatchId);

  const importMutation = useMutation({
    mutationFn: () => importPublicBatch(publicBatchId.toString()),
    onSuccess: () => {
      void refreshInsights(queryClient);
      queryClient.invalidateQueries({ queryKey: ['batches'], exact: true });

      Alert.alert(
        'Recipe Imported',
        'This recipe has been imported into your batches. You can find it in the batches screen.',
        [
          {
            text: 'Go to Batches',
            onPress: () => router.push('/(app)/(batches)'),
          },
          {
            text: 'Stay Here',
            style: 'cancel',
          },
        ]
      );
    },
    onError: () => {
      Alert.alert('Error', 'Failed to import recipe. Please try again.');
    },
  });

  const handleImport = () => {
    if (!publicBatchId) return;
    importMutation.mutate();
  };

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (error || !publicBatch) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <AppText style={[styles.errorText, { color: theme.colors.error }]}>
          Error loading batch.
        </AppText>
      </View>
    );
  }

  const viewerHasLiked = (publicBatch as { viewerHasLiked?: boolean }).viewerHasLiked ?? false;
  const likeCount = publicBatch.batch.likeCount ?? 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.divider },
        ]}
      >
        <Pressable
          onPress={() => toggleLike(!viewerHasLiked)}
          disabled={likePending}
          style={styles.likeContainer}
          accessibilityLabel={viewerHasLiked ? 'Unlike recipe' : 'Like recipe'}
        >
          <Icon
            name={viewerHasLiked ? 'favorite' : 'favorite-border'}
            type="material"
            size={22}
            color={viewerHasLiked ? theme.colors.error : theme.colors.faint}
          />
          <AppText style={[styles.likeCount, { color: theme.colors.faint }]}>{likeCount}</AppText>
        </Pressable>
        <ActionButton
          title="Import Recipe"
          variant="clear"
          icon={{
            name: 'file-download',
            type: 'material',
            size: 18,
            color: importMutation.isPending ? theme.colors.muted : theme.colors.primary,
          }}
          onPress={handleImport}
          loading={importMutation.isPending}
          disabled={importMutation.isPending}
          titleStyle={{
            color: importMutation.isPending ? theme.colors.muted : theme.colors.primary,
            fontWeight: '500',
            fontSize: 14,
          }}
          buttonStyle={[styles.actionButton, importMutation.isPending && { opacity: 0.6 }]}
        />
      </View>

      <ScrollView
        style={[styles.scrollView, { backgroundColor: theme.colors.surface }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Ingredients Section - Edge to Edge */}
        <PublicIngredientsSection />

        <View style={styles.content}>
          {/* Recipe Instructions Section */}
          <PublicRecipeInstructionsSection />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  likeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  likeCount: {
    fontSize: 14,
    minWidth: 16,
    textAlign: 'left',
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    minWidth: 120,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 20,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
  },
});
