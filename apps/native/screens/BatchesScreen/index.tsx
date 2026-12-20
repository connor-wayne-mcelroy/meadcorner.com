import { PageHeader } from '@/components/ui/PageHeader';
import { useAppTheme } from '@/theme';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BatchesList } from './BatchesList';
import { CreateBatchButton } from './CreateBatchButton';

export function BatchesScreen() {
  const theme = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <PageHeader title="Batches">
        <CreateBatchButton />
      </PageHeader>
      <BatchesList />
    </View>
  );
}

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
