import { RefractometerCorrectionCalculator } from '@/screens/Tools/RefractometerCorrectionCalculator';
import React from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';


export default function RefractometerCorrectionCalculatorScreen() {
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <RefractometerCorrectionCalculator />
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});