import { assignTag } from '@/api/tags';
import { GenericSearchModal } from '@/components/GenericSearchModal';
import { MeadBatch } from '@/api/batches';
import { useBatches } from '@/screens/BatchesScreen/BatchesList/useBatches';
import { useAppTheme } from '@/theme';
import { ListRow, RowContent, RowTitle, RowSubtitle, Chevron } from '@/components/ui/Surfaces';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React, { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';

interface AssignTagModalProps {
  visible: boolean;
  onClose: () => void;
  tagToken: string;
  onSuccess: () => void;
}

export function AssignTagModal({ visible, onClose, tagToken, onSuccess }: AssignTagModalProps) {
  const theme = useAppTheme();
  const { data: batches = [] } = useBatches();
  const [isAssigning, setIsAssigning] = useState(false);

  const handleAssign = async (batch: MeadBatch) => {
    setIsAssigning(true);

    try {
      await assignTag({
        token: tagToken,
        batchId: batch.id,
      });
      onSuccess();
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to assign tag');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleClose = () => {
    onClose();
  };

  return (
    <GenericSearchModal
      visible={visible}
      onClose={handleClose}
      searchPlaceholder="Search batches..."
      data={batches}
      keyExtractor={(batch) => batch.id.toString()}
      filterItem={(batch, query) =>
        batch.name.toLowerCase().includes(query.toLowerCase()) ||
        Boolean(batch.description && batch.description.toLowerCase().includes(query.toLowerCase()))
      }
      renderItem={(batch) => (
        <ListRow
          onPress={() => handleAssign(batch)}
          bottomDivider
          disabled={isAssigning}
        >
          <Icon
            name="local-drink"
            type="material"
            color={theme.colors.primary}
          />
          <RowContent>
            <RowTitle>{batch.name}</RowTitle>
            {batch.description && (
              <RowSubtitle style={{ color: theme.colors.muted }}>
                {batch.description}
              </RowSubtitle>
            )}
            <AppText style={[styles.batchStatus, { color: theme.colors.muted }]}>
              {batch.fermentationCompleted ? 'Complete' : 'Active'} • Started {new Date(batch.startDate).toLocaleDateString()}
            </AppText>
          </RowContent>
          <Chevron color={theme.colors.muted} />
        </ListRow>
      )}
    />
  );
}

const styles = StyleSheet.create({
  batchStatus: {
    fontSize: 12,
    marginTop: 2,
  },
}); 