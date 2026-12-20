import { BrixCalculator } from '@/screens/Tools/BrixCalculator';
import React from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';

export default function BrixCalculatorPage() {
  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <BrixCalculator />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
}); 