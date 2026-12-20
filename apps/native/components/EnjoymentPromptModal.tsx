import { useAppTheme } from '@/theme';
import { ActionButton } from '@/components/ui/Actions';
import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface EnjoymentPromptModalProps {
  visible: boolean;
  onYes: () => void;
  onNotReally: () => void;
}

export function EnjoymentPromptModal({ visible, onYes, onNotReally }: EnjoymentPromptModalProps) {
  const theme = useAppTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onNotReally}
    >
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <SafeAreaView edges={['bottom']}>
            <Text style={[styles.emoji, { color: theme.colors.text }]}>🍯</Text>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Are you enjoying Batch Journal?
            </Text>
            <Text style={[styles.subtitle, { color: theme.colors.muted }]}>
              Your feedback helps other mead makers discover the app.
            </Text>
            <View style={styles.buttons}>
              <ActionButton
                title="Yes!"
                onPress={onYes}
                buttonStyle={styles.primaryButton}
                titleStyle={styles.primaryButtonTitle}
              />
              <ActionButton
                title="Not really"
                variant="outline"
                onPress={onNotReally}
                buttonStyle={[styles.secondaryButton, { borderColor: theme.colors.divider }]}
                titleStyle={[styles.secondaryButtonTitle, { color: theme.colors.muted }]}
              />
            </View>
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  emoji: {
    fontSize: 48,
    textAlign: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  buttons: {
    gap: 12,
  },
  primaryButton: {
    borderRadius: 10,
    paddingVertical: 12,
  },
  primaryButtonTitle: {
    fontWeight: '600',
  },
  secondaryButton: {
    borderRadius: 10,
    paddingVertical: 12,
    backgroundColor: 'transparent',
  },
  secondaryButtonTitle: {
    fontWeight: '500',
  },
});
