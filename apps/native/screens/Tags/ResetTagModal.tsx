import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { Icon } from '@/components/ui/Icon';
import { ActionButton } from '@/components/ui/Actions';
import React from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

interface ResetTagModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting?: boolean;
}

export function ResetTagModal({ visible, onClose, onConfirm, isSubmitting = false }: ResetTagModalProps) {
  const theme = useAppTheme();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.content, { backgroundColor: theme.colors.background }]}>
        <AppText variant="title" style={styles.title}>
          Reset Tag
        </AppText>

        <ScrollView>
          <AppText style={styles.description}>
            This will permanently remove the batch assignment and delete any existing data collected from this tag. The QR code will no longer work when scanned.
          </AppText>

          <View style={styles.guidelines}>
            <View style={styles.guidelineSection}>
              <View style={styles.guidelineHeader}>
                <Icon
                  name="check-circle"
                  type="material"
                  color={theme.colors.success}
                  size={20}
                />
                <AppText style={[styles.guidelineTitle, { color: theme.colors.success }]}>
                  DO Reset
                </AppText>
              </View>
              <AppText style={[styles.guidelineText, { color: theme.colors.muted }]}>
                • You opened your own bottle and want to reuse the tag on a different bottle
              </AppText>
              <AppText style={[styles.guidelineText, { color: theme.colors.muted }]}>
                • You made a mistake and assigned the wrong batch
              </AppText>
              <AppText style={[styles.guidelineText, { color: theme.colors.muted }]}>
                • You want to test the system with a different batch
              </AppText>
              <AppText style={[styles.guidelineText, { color: theme.colors.muted }]}>
                • The bottle was lost or broken
              </AppText>
            </View>

            <View style={styles.guidelineSection}>
              <View style={styles.guidelineHeader}>
                <Icon
                  name="cancel"
                  type="material"
                  color={theme.colors.error}
                  size={20}
                />
                <AppText style={[styles.guidelineTitle, { color: theme.colors.error }]}>
                  DON&apos;T Reset
                </AppText>
              </View>
              <AppText style={[styles.guidelineText, { color: theme.colors.muted }]}>
                • Someone else still has the bottle with this tag
              </AppText>
              <AppText style={[styles.guidelineText, { color: theme.colors.muted }]}>
                • The tag has collected data you want to keep
              </AppText>
              <AppText style={[styles.guidelineText, { color: theme.colors.muted }]}>
                • You&apos;re unsure who has the bottle
              </AppText>
              <AppText style={[styles.guidelineText, { color: theme.colors.muted }]}>
                • You want to track this specific bottle&apos;s journey
              </AppText>
            </View>
          </View>

          <View
            style={[
              styles.warningContainer,
              {
                borderLeftColor: theme.colors.warning,borderLeftWidth: 2,
                borderColor: theme.colors.surfaceWarningBorder,
              },
            ]}
          >
            <AppText style={[styles.warningText, { color: theme.colors.surfaceWarningText }]}>
              ⚠️ This action cannot be undone. Make sure you really want to reset this tag.
            </AppText>
          </View>
        </ScrollView>

        <ActionButton
          title="Cancel"
          variant="outline"
          onPress={onClose}
          disabled={isSubmitting}
          buttonStyle={{
            backgroundColor: theme.colors.background,
          }}
        />
        <ActionButton
          title={isSubmitting ? 'Resetting...' : 'Reset Tag'}
          color="error"
          onPress={onConfirm}
          disabled={isSubmitting}
          loading={isSubmitting}
          titleStyle={{
            color: theme.colors.surface,
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: 20,
  },
  title: {
    marginBottom: 16,
    textAlign: 'center',
  },
  description: {
    marginBottom: 16,
    lineHeight: 20,
  },
  guidelines: {
    marginBottom: 16,
  },
  guidelineSection: {
    marginBottom: 16,
  },
  guidelineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  guidelineTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  guidelineText: {
    fontSize: 14,
    marginBottom: 4,
    lineHeight: 18,
  },
  warningContainer: {
    padding: 12,
    marginBottom: 16,
  },
  warningText: {
    fontSize: 14,
    textAlign: 'center',
  },
});
