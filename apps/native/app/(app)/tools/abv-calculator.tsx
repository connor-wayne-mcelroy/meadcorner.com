import { ABVCalculator } from '@/screens/Tools/ABVCalculator';
import React from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';

export default function ABVCalculatorPage() {
  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <ABVCalculator />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
}); 