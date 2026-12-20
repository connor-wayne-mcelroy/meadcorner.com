import { updateBatch } from '@/api/batches';
import { queryClient } from '@/api/client';
import { useErrorHandler } from '@/hooks/useErrorHandler';
import { withPhotoPicker } from '@/utils/pickPhoto';
import type { MeadBatch } from '@/api/batches';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { ActionButton } from '@/components/ui/Actions';
import { AppText } from '@/components/ui/Typography';
import { useMutation } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { waitForCompressedImages } from '../../utils/imageUtils';
import { uploadErrorMessage, uploadImageToFirebase } from '../../utils/uploadImage';

interface UploadLabelDialogProps {
  batch: MeadBatch;
  open: boolean;
  onClose: () => void;
}

export function UploadLabelDialog({ batch, open, onClose }: UploadLabelDialogProps) {
  const theme = useAppTheme();
  const handleError = useErrorHandler();
  const insets = useSafeAreaInsets();

  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const updateBatchMutation = useMutation({
    mutationFn: async (labelUrl: string) => {
      return updateBatch(batch.id, { labelUrl });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['batches', batch.id] });
      reset();
      onClose();
    },
    onError: handleError,
  });

  const reset = () => {
    setSelectedImageUri(null);
    setIsUploading(false);
  };

  const handleClose = () => {
    if (!isUploading && !updateBatchMutation.isPending) {
      reset();
      onClose();
    }
  };

  const pickImage = async () => {
    try {
      // One picker at a time, and its pending result never reaches a journal.
      const result = await withPhotoPicker(null, () => ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1], // Square crop
        quality: 0.9,
      }));

      if (result && !result.canceled && result.assets.length > 0) {
        setSelectedImageUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const handleUpload = async () => {
    if (!selectedImageUri) return;

    setIsUploading(true);
    try {
      // Upload to Firebase Storage
      const timestamp = Date.now();
      const downloadURL = await uploadImageToFirebase(
        selectedImageUri,
        `${timestamp}-${batch.id}.jpg`,
        'labels'
      );

      // Wait for compressed images (best effort)
      try {
        await waitForCompressedImages(downloadURL, 3, 3000);
      } catch {
        // Ignore - best effort
      }

      // Update batch with label URL
      await updateBatchMutation.mutateAsync(downloadURL);
    } catch (error) {
      setIsUploading(false);
      Alert.alert('Error', uploadErrorMessage(error, 'Failed to upload label. Please try again.'));
    }
  };

  const isLoading = isUploading || updateBatchMutation.isPending;

  return (
    <Modal
      visible={open}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          style={styles.container}
          behavior="padding"
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
              {/* Header */}
              <View style={[styles.header, { borderBottomColor: theme.colors.divider }]}>
                <Icon
                  name="close"
                  type="material"
                  size={24}
                  onPress={handleClose}
                  disabled={isLoading}
                  color={theme.colors.text}
                />
                <ActionButton
                  title={isLoading ? 'Processing...' : batch.labelUrl && !selectedImageUri ? 'Change Image' : selectedImageUri ? 'Upload' : 'Select Image'}
                  disabled={isLoading || (!selectedImageUri && !batch.labelUrl)}
                  loading={isLoading}
                  onPress={selectedImageUri ? handleUpload : pickImage}
                />
              </View>

              {/* Content */}
              <ScrollView
                contentContainerStyle={[
                  styles.contentContainer,
                  { paddingBottom: 42 + insets.bottom }
                ]}
                keyboardShouldPersistTaps="handled"
              >
            {selectedImageUri ? (
              <View style={styles.previewContainer}>
                <View style={styles.previewImageContainer}>
                  <Image source={{ uri: selectedImageUri }} style={styles.previewImage} />
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedImageUri(null)}
                  style={[styles.removeImageButton, { backgroundColor: theme.colors.error }]}
                >
                  <AppText style={styles.removeImageText}>Cancel</AppText>
                </TouchableOpacity>
              </View>
            ) : batch.labelUrl ? (
              <View style={styles.previewContainer}>
                <View style={styles.previewImageContainer}>
                  <Image source={{ uri: batch.labelUrl }} style={styles.previewImage} />
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.uploadArea,
                  {
                    borderColor: theme.colors.divider,
                    backgroundColor: theme.colors.background,
                  },
                ]}
                onPress={pickImage}
                disabled={isLoading}
              >
                <AppText style={[styles.uploadIcon, { color: theme.colors.muted }]}>📷</AppText>
                <AppText style={[styles.uploadText, { color: theme.colors.text }]}>
                  Tap to select image
                </AppText>
                <AppText style={[styles.uploadHint, { color: theme.colors.muted }]}>
                  Image will be cropped to square
                </AppText>
              </TouchableOpacity>
            )}

            {/* Tips Section */}
            <View
              style={[
                styles.tipsContainer, { borderColor: theme.colors.divider },
              ]}
            >
              <AppText style={[styles.tipsTitle, { color: theme.colors.text }]}>
                Tips for best print results
              </AppText>
              <AppText style={[styles.tipsText, { color: theme.colors.muted }]}>
                • Use a square image (1:1 ratio). This tool enforces a square crop.{'\n'}
                • Keep important text/logos inside a safe area (about 90% of the square) to avoid
                edge trimming.{'\n'}
                • Recommended size: at least 1024 × 1024 px for crisp prints.{'\n'}
                • Avoid placing critical details near the edges.
              </AppText>
            </View>
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  contentContainer: {
    padding: 16,
  },
  previewContainer: {
    marginBottom: 16,
  },
  previewImageContainer: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
    backgroundColor: '#f0f0f0',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  uploadArea: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  uploadIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  uploadText: {
    fontSize: 18,
    fontWeight: '500',
    marginBottom: 4,
  },
  uploadHint: {
    fontSize: 14,
  },
  removeImageButton: {
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  removeImageText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  tipsContainer: { paddingVertical: 14, borderBottomWidth: 1 },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  tipsText: {
    fontSize: 14,
    lineHeight: 20,
  },
});
