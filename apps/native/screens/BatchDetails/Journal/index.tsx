import { BottlingChecklist } from '@/screens/BatchDetails/Journal/BottlingChecklist';
import { ExpandableFAB } from '@/screens/BatchDetails/Journal/ExpandableFAB';
import { JournalTimeline } from '@/screens/BatchDetails/Journal/JournalTimeline';
import { NextUp } from '@/screens/BatchDetails/NextUp';
import { useBatchId } from '@/screens/BatchDetails/hooks/useBatchId';
import { useAppTheme } from '@/theme';
import React from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

export function BatchJournal() {
  const batchId = useBatchId();
  const theme = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <JournalTimeline
          batchId={batchId}
          header={
            <>
              <NextUp batchId={batchId} />
              <BottlingChecklist batchId={batchId} />
            </>
          }
        />
      </KeyboardAvoidingView>

      <ExpandableFAB batchId={batchId} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
