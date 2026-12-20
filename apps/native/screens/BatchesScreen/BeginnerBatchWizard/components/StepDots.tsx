import { useAppTheme } from '@/theme';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { Step } from '../types';

interface StepDotsProps {
  step: Step;
}

export function StepDots({ step }: StepDotsProps) {
  const theme = useAppTheme();
  return (
    <View style={styles.dots}>
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={[
            styles.dot,
            { backgroundColor: i <= step ? theme.colors.primary : theme.colors.faint },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', gap: 8, marginTop: 14 },
  dot: { width: 14, height: 6, borderRadius: 999 },
});
