import { MeadBatch } from '@/api/batches';
import { useExportBatchCsv } from '@/hooks/exports/useExportBatchCsv';
import { useAppTheme } from '@/theme';
import { ListRow, RowContent, RowTitle } from '@/components/ui/Surfaces';
import { Icon } from '@/components/ui/Icon';
import React, { useState } from 'react';
import { Modal, StyleProp, StyleSheet, TextStyle, TouchableOpacity, View } from 'react-native';
import { EditBatch } from '../EditBatch';

interface MenuItem {
  key: string;
  icon: string;
  title: string;
  onPress: () => void;
  titleStyle?: StyleProp<TextStyle>;
  disabled?: boolean;
}

interface BatchMenuProps {
  visible: boolean;
  onClose: () => void;
  isPublic: boolean;
  batch: MeadBatch;
  onTogglePublicity: () => void;
  onDelete: () => void;
}

export function BatchMenu({
  visible,
  onClose,
  isPublic,
  batch,
  onTogglePublicity,
  onDelete,
}: BatchMenuProps) {
  const theme = useAppTheme();
  const [editModalVisible, setEditModalVisible] = useState(false);
  const exportCsv = useExportBatchCsv();

  const menuItems: MenuItem[] = [
    {
      key: 'edit',
      icon: 'edit',
      title: 'Edit',
      onPress: () => {
        onClose();
        setEditModalVisible(true);
      },
    },
    {
      key: 'export',
      icon: 'file-download',
      // One export at a time: a second would download again, and Android
      // allows only one share sheet open at once.
      title: exportCsv.isPending ? 'Exporting CSV…' : 'Export CSV',
      disabled: exportCsv.isPending,
      onPress: () => {
        onClose();
        exportCsv.mutate({ id: batch.id, name: batch.name });
      },
    },
  ];

  if (isPublic) {
    menuItems.push({
      key: 'publicity',
      icon: 'public-off',
      title: 'Make Private',
      onPress: () => {
        onClose();
        onTogglePublicity();
      },
    });
  }

  menuItems.push({
    key: 'delete',
    icon: 'delete',
    title: 'Delete',
    onPress: () => {
      onClose();
      onDelete();
    },
    titleStyle: { color: theme.colors.muted },
  });

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={onClose}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={onClose}
        >
          <View style={[
            styles.bottomSheet,
            {
              backgroundColor: theme.colors.surface,
              shadowColor: theme.colors.text,
            }
          ]}>
            {menuItems.map(item => (
              <ListRow
                key={item.key}
                onPress={item.onPress}
                disabled={item.disabled}
                accessibilityState={{ disabled: !!item.disabled }}
              >
                <Icon
                  name={item.icon}
                  type="material"
                  color={item.disabled || item.key === 'delete' ? theme.colors.muted : theme.colors.primary}
                />
                <RowContent>
                  <RowTitle style={[item.titleStyle, item.disabled && { color: theme.colors.muted }]}>
                    {item.title}
                  </RowTitle>
                </RowContent>
              </ListRow>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={editModalVisible}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <EditBatch
          batch={batch}
          onClose={() => setEditModalVisible(false)}
        />
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 0,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
}); 
