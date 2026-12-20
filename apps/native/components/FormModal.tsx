import React from 'react';
import { Modal, ModalProps } from 'react-native';

interface FormModalProps extends Omit<ModalProps, 'animationType' | 'presentationStyle' | 'onRequestClose'> {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export function FormModal({
  visible,
  onClose,
  children,
  ...rest
}: FormModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
      {...rest}
    >
      {children}
    </Modal>
  );
}

