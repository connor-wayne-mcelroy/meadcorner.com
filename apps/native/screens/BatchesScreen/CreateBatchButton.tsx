import { AddButton } from '@/components/ui/PageHeader';
import React, { useState } from 'react';
import { Modal } from 'react-native';
import { CreateBatch } from './CreateBatch';

export function CreateBatchButton() {
  const [modalVisible, setModalVisible] = useState(false);

  return (
    <>
      <AddButton label="Create batch" onPress={() => setModalVisible(true)} />

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <CreateBatch onClose={() => setModalVisible(false)} />
      </Modal>
    </>
  );
}
