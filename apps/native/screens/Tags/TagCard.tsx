import { webOrigin } from '@/runtime';
import type { TagWithBatch } from '@/schemas/tags';
import { useAppTheme } from '@/theme';
import { Section, StatusBadge } from '@/components/ui/Surfaces';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import React, { useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';
import { resetTag } from '../../api/tags';
import { AssignTagModal } from './AssignTagModal';
import { ResetTagModal } from './ResetTagModal';
import { UpdateRecipientModal } from './UpdateRecipientModal';

interface TagCardProps {
  tag: TagWithBatch;
  onRefetch: () => void;
}

export function TagCard({ tag, onRefetch }: TagCardProps) {
  const theme = useAppTheme();
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [recipientModalOpen, setRecipientModalOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const handleAssignTag = () => {
    setAssignModalOpen(true);
  };

  const handleAssignSuccess = () => {
    setAssignModalOpen(false);
    onRefetch();
  };

  const handleResetTag = () => {
    setResetModalOpen(true);
  };

  const handleResetConfirm = async () => {
    setIsResetting(true);
    try {
      await resetTag({ token: tag.token });
      setResetModalOpen(false);
      onRefetch();
    } catch {
      Alert.alert('Error', 'Failed to reset tag');
    } finally {
      setIsResetting(false);
    }
  };

  const handleUpdateRecipient = () => {
    setRecipientModalOpen(true);
  };

  const handleRecipientUpdateSuccess = () => {
    setRecipientModalOpen(false);
    onRefetch();
  };

  const handlePreview = () => {
    const url = `${webOrigin}/scan/${tag.token}`;
    Linking.openURL(url).catch((err) => {
      Alert.alert('Error', 'Could not open preview link');
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <>
      <Section>
        <View style={styles.cardHeader}>
          <AppText style={styles.tokenText}>{tag.token.substring(0, 8)}</AppText>
          <StatusBadge
            title={tag.assignedBatchId ? 'Assigned' : 'Unassigned'}
            variant={tag.assignedBatchId ? 'solid' : 'outline'}
            color={tag.assignedBatchId ? 'success' : 'primary'}
          />
        </View>

        {tag.batch && <AppText style={styles.batchName}>{tag.batch.name}</AppText>}

        {/* Recipient Information */}
        {tag.recipientName && (
          <View style={styles.recipientInfo}>
            <AppText style={[styles.recipientName, { color: theme.colors.muted }]}>
              For {tag.recipientName}
            </AppText>
            {tag.personalNote && (
              <AppText style={[styles.personalNote, { color: theme.colors.muted }]}>
                &quot;{tag.personalNote}&quot;
              </AppText>
            )}
          </View>
        )}

        {!tag.recipientName && tag.assignedBatchId && (
          <AppText style={[styles.noRecipient, { color: theme.colors.muted }]}>
            No recipient assigned
          </AppText>
        )}

        {/* Review Information */}
        {tag.reviewText && (
          <View style={[styles.reviewContainer, { borderColor: theme.colors.divider }]}>
            <AppText style={styles.reviewText}>&quot;{tag.reviewText}&quot;</AppText>
            <AppText style={[styles.reviewDate, { color: theme.colors.muted }]}>
              - {formatDate(tag.reviewCreatedAt ?? '')}
            </AppText>
          </View>
        )}

        {/* Date Information */}
        <View style={styles.dateContainer}>
          <AppText style={[styles.dateText, { color: theme.colors.muted }]}>
            Created: {formatDate(tag.createdAt)}
          </AppText>
          {tag.assignedAt && (
            <AppText style={[styles.dateText, { color: theme.colors.muted }]}>
              Assigned: {formatDate(tag.assignedAt)}
            </AppText>
          )}
        </View>

        {/* Card Actions */}
        <View style={styles.cardActions}>
          {tag.assignedBatchId ? (
            <View style={styles.assignedActions}>
              <ActionButton
                title={tag.recipientName ? 'Update Recipient' : 'Add Recipient'}
                variant="solid"
                compact
                onPress={handleUpdateRecipient}
                containerStyle={styles.actionButton}
              />
              <View style={styles.actionRow}>
                <ActionButton
                  title="Preview"
                  variant="outline"
                  compact
                  icon={{
                    name: 'open-in-new',
                    type: 'material',
                    size: 16,
                    color: theme.colors.primary,
                  }}
                  onPress={handlePreview}
                  containerStyle={[styles.actionButton, styles.previewButton]}
                  buttonStyle={{
                    backgroundColor: theme.colors.surface,
                  }}
                />
                <ActionButton
                  variant="clear"
                  icon={{
                    name: 'refresh',
                    type: 'material',
                    size: 20,
                    color: theme.colors.error,
                  }}
                  accessibilityLabel="Reset tag"
                  onPress={handleResetTag}
                  containerStyle={styles.resetButton}
                />
              </View>
            </View>
          ) : (
            <ActionButton
              title="Assign"
              variant="solid"
              compact
              icon={{
                name: 'assignment',
                type: 'material',
                size: 16,
                color: theme.colors.onPrimary,
              }}
              onPress={handleAssignTag}
              containerStyle={styles.actionButton}
            />
          )}
        </View>
      </Section>

      <AssignTagModal
        visible={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        onSuccess={handleAssignSuccess}
        tagToken={tag.token}
      />

      <ResetTagModal
        visible={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onConfirm={handleResetConfirm}
        isSubmitting={isResetting}
      />

      <UpdateRecipientModal
        visible={recipientModalOpen}
        onClose={() => setRecipientModalOpen(false)}
        onSuccess={handleRecipientUpdateSuccess}
        tagToken={tag.token}
        currentRecipientName={tag.recipientName}
        currentPersonalNote={tag.personalNote}
      />
    </>
  );
}

const styles = StyleSheet.create({
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  tokenText: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  batchName: {
    fontWeight: '700',
    fontSize: 20,
    marginBottom: 12,
  },
  recipientInfo: {
    marginBottom: 12,
  },
  recipientName: {
    fontSize: 14,
    fontWeight: '600',
  },
  personalNote: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 4,
  },
  noRecipient: {
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 12,
  },
  reviewContainer: { paddingVertical: 14, borderBottomWidth: 1 },
  reviewText: {
    fontSize: 14,
    fontStyle: 'italic',
    marginBottom: 4,
  },
  reviewDate: {
    fontSize: 12,
  },
  dateContainer: {
    marginBottom: 12,
  },
  dateText: {
    fontSize: 12,
    marginBottom: 2,
  },
  cardActions: {
    marginTop: 4,
  },
  assignedActions: {
    gap: 8,
  },
  actionButton: {
    marginBottom: 0,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewButton: {
    flex: 1,
  },
  resetButton: {
    width: 48,

    alignSelf: 'center',
  },
});
