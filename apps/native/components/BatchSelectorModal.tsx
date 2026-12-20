import { GenericSearchModal } from '@/components/GenericSearchModal';
import { MeadBatch } from '@/api/batches';
import { useBatches } from '@/screens/BatchesScreen/BatchesList/useBatches';
import { useAppTheme } from '@/theme';
import { ListRow, RowContent, RowTitle, RowSubtitle, Chevron } from '@/components/ui/Surfaces';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { StyleSheet } from 'react-native';

interface BatchSelectorModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (batch: MeadBatch) => void;
  title?: string;
  searchPlaceholder?: string;
}

export function BatchSelectorModal({
  visible,
  onClose,
  onSelect,
  title = "Select Batch",
  searchPlaceholder = "Search batches...",
}: BatchSelectorModalProps) {
  const theme = useAppTheme();
  const { data: batches = [] } = useBatches();

  const handleSelect = (batch: MeadBatch) => {
    onSelect(batch);
    onClose();
  };

  return (
    <GenericSearchModal
      visible={visible}
      onClose={onClose}
      searchPlaceholder={searchPlaceholder}
      data={batches}
      keyExtractor={(batch) => batch.id.toString()}
      filterItem={(batch, query) =>
        batch.name.toLowerCase().includes(query.toLowerCase()) ||
        Boolean(batch.description && batch.description.toLowerCase().includes(query.toLowerCase()))
      }
      renderItem={(batch) => (
        <ListRow
          onPress={() => handleSelect(batch)}
          bottomDivider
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
