import { batchCopyName } from '@/schemas/batch';
import { useDuplicateBatch } from '@/components/CustomBatchDetailsHeader/useDuplicateBatch';
import { useToggleBatchCommunity } from '@/components/CustomBatchDetailsHeader/useToggleBatchCommunity';
import { useBatch } from '@/hooks/useBatch';
import { useRecipePdf } from '@/hooks/useRecipePdf';
import { useBatchId } from '@/screens/BatchDetails/hooks/useBatchId';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { IngredientsSection } from './Ingredients';
import { PublishRecipeModal } from './PublishRecipeModal';
import { RecipeFAB } from './RecipeFAB';
import { RecipeInstructionsSection } from './RecipeInstructionsSection';

export function BatchRecipe() {
  const theme = useAppTheme();
  const batchId = useBatchId();
  const { data: batch, isLoading, error } = useBatch(batchId);
  const recipePdf = useRecipePdf();
  const duplicateBatch = useDuplicateBatch();
  const toggleCommunity = useToggleBatchCommunity();
  const [publishModalVisible, setPublishModalVisible] = useState(false);

  const handlePrintRecipe = () => {
    recipePdf.mutate(batchId);
  };

  const handleDuplicateRecipe = () => {
    if (!batch) return;

    duplicateBatch.mutate(
      {
        id: batchId,
        data: { name: batchCopyName(batch.name), startDate: new Date().toISOString() },
      },
      {
        onSuccess: () => {
          Alert.alert(
            'Recipe Duplicated',
            'Your recipe has been duplicated successfully. You can find the new batch in the batches screen.',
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
      }
    );
  };

  const handlePublishRecipe = () => {
    setPublishModalVisible(true);
  };

  const handleConfirmPublish = () => {
    if (!batch) return;

    toggleCommunity.mutate(
      { id: batchId, showInCommunity: true },
      {
        onSuccess: () => {
          setPublishModalVisible(false);
          Alert.alert(
            'Recipe Published',
            'Your recipe has been published to the community successfully!'
          );
        },
      }
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <AppText>Loading batch...</AppText>
      </View>
    );
  }

  if (error || !batch) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <AppText>Error loading batch.</AppText>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: theme.colors.background, borderBottomColor: theme.colors.divider },
        ]}
      >
        <View style={styles.buttonContainer}>
          {[
            {
              title: 'Print',
              icon: 'print',
              onPress: handlePrintRecipe,
              loading: recipePdf.isPending,
            },
            {
              title: 'Duplicate',
              icon: 'content-copy',
              onPress: handleDuplicateRecipe,
              loading: duplicateBatch.isPending,
            },
            ...(!batch.showInCommunity
              ? [
                  {
                    title: 'Publish',
                    icon: 'share',
                    onPress: handlePublishRecipe,
                    loading: toggleCommunity.isPending,
                  },
                ]
              : []),
          ].map(({ icon, ...action }) => (
            <ActionButton
              key={action.title}
              {...action}
              variant="clear"
              icon={{ name: icon, type: 'material', size: 18, color: theme.colors.primary }}
              buttonStyle={styles.actionButton}
              titleStyle={{ fontSize: 14 }}
            />
          ))}
        </View>
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={[styles.scrollView, { backgroundColor: theme.colors.background }]}
        showsVerticalScrollIndicator={false}
      >
        <IngredientsSection />

        <View style={styles.content}>
          <RecipeInstructionsSection />
        </View>
      </ScrollView>

      <RecipeFAB batchId={batchId} />

      <PublishRecipeModal
        visible={publishModalVisible}
        onClose={() => setPublishModalVisible(false)}
        onConfirm={handleConfirmPublish}
        isSubmitting={toggleCommunity.isPending}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
  },
  buttonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    flexWrap: 'wrap',
  },

  actionButton: {
    paddingHorizontal: 9,
    paddingVertical: 8,
    minHeight: 44,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 80, // Add padding for FAB
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
