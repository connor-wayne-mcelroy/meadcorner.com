import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';
import { SheetModal } from './SheetModal';

function renderModal(loading: boolean, onClose: jest.Mock) {
  return render(
    <SheetModal visible title="Rename" onClose={onClose} primary={{ title: 'Save', onPress: jest.fn(), loading }}>
      <Text>Body</Text>
    </SheetModal>,
  );
}

describe('SheetModal', () => {
  it('closes from the backdrop and the system back action when idle', () => {
    const onClose = jest.fn();
    const { UNSAFE_getByType } = renderModal(false, onClose);
    fireEvent.press(screen.getByLabelText('Close'));
    const { Modal } = jest.requireActual('react-native');
    UNSAFE_getByType(Modal).props.onRequestClose();
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('cannot be dismissed while the primary action is in flight', () => {
    const onClose = jest.fn();
    const { UNSAFE_getByType } = renderModal(true, onClose);
    fireEvent.press(screen.getByLabelText('Close'));
    const { Modal } = jest.requireActual('react-native');
    UNSAFE_getByType(Modal).props.onRequestClose();
    fireEvent.press(screen.getByText('Cancel'));
    expect(onClose).not.toHaveBeenCalled();
  });
});
