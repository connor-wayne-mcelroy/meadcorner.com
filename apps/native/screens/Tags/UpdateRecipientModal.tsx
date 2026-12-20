import { updateRecipientInfo } from '@/api/tags';
import { CreateForm } from '@/components/CreateForm';
import type { UpdateRecipientInfoRequest } from '@/schemas/tags';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { FormField } from '@/components/ui/Fields';
import React, { useState } from 'react';
import { Alert, Modal, StyleSheet } from 'react-native';

interface UpdateRecipientModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tagToken: string;
  currentRecipientName?: string | null;
  currentPersonalNote?: string | null;
}

export function UpdateRecipientModal({
  visible,
  onClose,
  onSuccess,
  tagToken,
  currentRecipientName,
  currentPersonalNote,
}: UpdateRecipientModalProps) {
  const theme = useAppTheme();
  const [recipientName, setRecipientName] = useState(currentRecipientName || '');
  const [personalNote, setPersonalNote] = useState(currentPersonalNote || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);

    try {
      const payload: UpdateRecipientInfoRequest = {};
      if (recipientName.trim()) {
        payload.recipientName = recipientName.trim();
      } else {
        payload.recipientName = null;
      }
      if (personalNote.trim()) {
        payload.personalNote = personalNote.trim();
      } else {
        payload.personalNote = null;
      }

      await updateRecipientInfo(tagToken, payload);
      onSuccess();
      onClose();
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to update recipient info');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setRecipientName(currentRecipientName || '');
      setPersonalNote(currentPersonalNote || '');
      onClose();
    }
  };

  const isFormValid = recipientName.trim() || personalNote.trim();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={handleClose}
    >
      <CreateForm
        onClose={handleClose}
        actionButton={{
          title: isSubmitting ? 'Updating...' : 'Update',
          onPress: handleSubmit,
          disabled: isSubmitting || !isFormValid,
          loading: isSubmitting,
        }}
      >
        <AppText variant="title" style={styles.title}>
          Update Recipient Information
        </AppText>

        <AppText style={[styles.description, { color: theme.colors.muted }]}>
          Add the name of the person you&apos;re giving this bottle to and a personal note they&apos;ll see when they scan the QR code.
        </AppText>

        <FormField
          label="Recipient Name"
          value={recipientName}
          onChangeText={setRecipientName}
          placeholder="Who are you giving this bottle to?"
          containerStyle={styles.inputContainer}
          style={{ color: theme.colors.muted }}
        />

        <FormField
          label="Personal Note"
          value={personalNote}
          onChangeText={setPersonalNote}
          placeholder="Add a personal message for the recipient..."
          multiline
          numberOfLines={4}
          containerStyle={styles.inputContainer}
          style={{ color: theme.colors.muted }}
        />
      </CreateForm>
    </Modal>
  );
}

const styles = StyleSheet.create({
  title: {
    marginBottom: 16,
    textAlign: 'center',
  },
  description: {
    marginBottom: 16,
    lineHeight: 20,
  },
  inputContainer: {
    marginBottom: 16,
  },
}); 