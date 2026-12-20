import { BacksweeteningCalculator } from '@/screens/Tools/BacksweeteningCalculator';
import React from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';

export default function BacksweeteningCalculatorPage() {
  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <BacksweeteningCalculator />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
}); 