import { TOSNA30Calculator } from '@/screens/Tools/TOSNA30Calculator';
import React from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';

export default function TOSNA30CalculatorPage() {
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <TOSNA30Calculator />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
}); 