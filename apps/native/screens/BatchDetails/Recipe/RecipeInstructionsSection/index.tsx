import { useBatch } from '@/hooks/useBatch';
import { updateBatchSchema, UpdateMeadBatch } from '@/schemas/batch';
import { useBatchId } from '@/screens/BatchDetails/hooks/useBatchId';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUpdateBatch } from '../../../../components/CustomBatchDetailsHeader/EditBatch/useUpdateBatch';

export function RecipeInstructionsSection() {
  const theme = useAppTheme();
  const batchId = useBatchId();
  const { data: batch } = useBatch(batchId);
  const updateBatch = useUpdateBatch();
  const [isEditing, setIsEditing] = useState(false);
  const insets = useSafeAreaInsets();

  const methods = useForm<UpdateMeadBatch>({
    defaultValues: {
      recipeInstructions: '',
    },
    resolver: zodResolver(updateBatchSchema),
    mode: 'onChange',
  });

  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = methods;

  // Initialize only when opening. Background refreshes must not erase a draft.
  const edit = () => {
    reset({ recipeInstructions: batch?.recipeInstructions ?? '' });
    setIsEditing(true);
  };

  const onSubmit = (data: UpdateMeadBatch) => {
    if (!batch) return;

    updateBatch.mutate(
      {
        id: batchId,
        data: {
          recipeInstructions: data.recipeInstructions,
        },
      },
      {
        onSuccess: () => {
          setIsEditing(false);
        },
      }
    );
  };

  return (
    <>
      <View style={styles.container}>
        <TouchableOpacity
          style={styles.contentContainer}
          accessibilityRole="button"
          accessibilityLabel="Edit instructions"
          onPress={edit}
          activeOpacity={0.7}
        >
          <View style={styles.sectionHeader}>
            <AppText variant="title">Instructions</AppText>
            <AppText variant="label" style={{ color: theme.colors.primary }}>
              {batch?.recipeInstructions ? 'Edit' : 'Add'}
            </AppText>
          </View>
          <AppText variant={batch?.recipeInstructions ? 'body' : 'caption'}>
            {batch?.recipeInstructions || 'Add brewing steps and notes for next time.'}
          </AppText>
        </TouchableOpacity>
      </View>

      <Modal
        visible={isEditing}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setIsEditing(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.colors.surface }]}>
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: theme.colors.surface,
                borderBottomColor: theme.colors.divider,
                paddingTop: Math.max(insets.top, 12),
              },
            ]}
          >
            <ActionButton
              title="Cancel"
              variant="clear"
              onPress={() => setIsEditing(false)}
              titleStyle={{ color: theme.colors.muted }}
            />
            <ActionButton
              title="Save"
              onPress={handleSubmit(onSubmit)}
              loading={updateBatch.isPending}
              disabled={updateBatch.isPending || !isDirty}
              buttonStyle={{
                backgroundColor: theme.colors.primary,
                borderRadius: 8,
                paddingHorizontal: 16,
              }}
              titleStyle={{ color: theme.colors.onPrimary, fontWeight: '600' }}
            />
          </View>

          <KeyboardAvoidingView
            style={styles.keyboardAvoidingView}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 30}
          >
            <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
              <Controller
                name="recipeInstructions"
                control={control}
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    accessibilityLabel="Instructions"
                    placeholder="Write your brewing steps…"
                    value={value || ''}
                    onChangeText={onChange}
                    multiline
                    textAlignVertical="top"
                    editable={!updateBatch.isPending}
                    autoFocus
                    style={[styles.textInput, { color: theme.colors.text }]}
                    placeholderTextColor={theme.colors.muted}
                  />
                )}
              />
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  contentContainer: {
    paddingVertical: 16,
    minHeight: 60,
    justifyContent: 'center',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    textAlignVertical: 'top',
  },
});
