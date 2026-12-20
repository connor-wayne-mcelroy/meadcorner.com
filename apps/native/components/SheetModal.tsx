import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

type Action = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  destructive?: boolean;
};

interface Props {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  primary?: Action;
  closeLabel?: string;
}

// A small centered dialog: title, scrollable body, Cancel + one primary action.
export function SheetModal({ visible, title, onClose, children, primary, closeLabel = 'Cancel' }: Props) {
  const theme = useAppTheme();
  // While the primary action is in flight, every way of dismissing is
  // blocked (Cancel, backdrop, Android back): closing would look like a
  // cancel even though the request still completes.
  const busy = primary?.loading === true;
  const dismiss = () => { if (!busy) onClose(); };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={dismiss}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <Pressable style={styles.backdrop} onPress={dismiss} accessibilityLabel="Close" />
        <View style={styles.center} pointerEvents="box-none">
          <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
            <AppText style={[styles.title, { color: theme.colors.text }]}>{title}</AppText>
            <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
            <View style={styles.actions}>
              <ActionButton title={closeLabel} variant="clear" onPress={dismiss} disabled={busy} />
              {primary && (
                <ActionButton
                  title={primary.title}
                  onPress={primary.onPress}
                  disabled={primary.disabled}
                  loading={primary.loading}
                  color={primary.destructive ? 'error' : 'primary'}
                  buttonStyle={styles.primaryButton}
                />
              )}
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)' },
  center: { flex: 1, justifyContent: 'center', padding: 24 },
  card: { borderRadius: 14, padding: 20, maxHeight: '85%' },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  body: { flexGrow: 0 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 16, gap: 8 },
  primaryButton: { borderRadius: 8, paddingHorizontal: 16 },
});
