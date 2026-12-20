import React from 'react';
import { StyleSheet, View } from 'react-native';
import { UnitToggle } from './UnitToggle';
import { VolumeInputField } from './VolumeInputField';

interface VolumeInputProps {
  isPending: boolean;
}

export function VolumeInput({ isPending }: VolumeInputProps) {
  return (
    <View style={styles.volumeRow}>
      <VolumeInputField isPending={isPending} />
      <UnitToggle isPending={isPending} />
    </View>
  );
}

const styles = StyleSheet.create({
  volumeRow: {
    marginBottom: 14,
    flexDirection: 'row',
    gap: 12,
  },
});
