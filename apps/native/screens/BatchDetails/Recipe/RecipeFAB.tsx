import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { AddBatchIngredientModal } from './Ingredients/AddBatchIngredientModal';

interface RecipeFABProps {
  batchId: number;
}

export function RecipeFAB({ batchId }: RecipeFABProps) {
  const theme = useAppTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const handlePress = () => {
    setModalVisible(true);
  };

  const handleClose = () => {
    setModalVisible(false);
  };

  return (
    <>
      <View style={styles.container}>
        <TouchableOpacity
          style={[
            styles.fab,
            {
              backgroundColor: theme.colors.primary,
            }
          ]}
          accessibilityLabel="Add ingredient" accessibilityRole="button" onPress={handlePress}
        >
          <Icon
            name="add"
            type="material"
            color={theme.colors.onPrimary}
            size={24}
          />
        </TouchableOpacity>
      </View>

      <AddBatchIngredientModal
        visible={modalVisible}
        onClose={handleClose}
        batchId={batchId}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    alignItems: 'center',
  },
  fab: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
});
