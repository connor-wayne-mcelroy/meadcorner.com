import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { IngredientSearchModal } from './index';

jest.mock('../../hooks/useIngredients', () => ({
  useIngredients: () => ({ data: [{ id: 1, name: 'EC-1118', categoryId: 1 }] }),
}));
jest.mock('./useIngredientCategories', () => ({
  useIngredientCategories: () => ({ data: [{ id: 1, name: 'Yeast' }] }),
}));
jest.mock('@/screens/Ingredients/CreateIngredientModal/useCreateIngredient', () => ({
  useCreateIngredient: () => ({ mutate: jest.fn(), isPending: false }),
}));

describe('IngredientSearchModal', () => {
  it('presents the create form on top of the search modal', () => {
    const { UNSAFE_getAllByType } = render(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
        <IngredientSearchModal visible onClose={jest.fn()} onSelect={jest.fn()} />
      </SafeAreaProvider>,
    );

    fireEvent.press(screen.getByText('Create New'));

    // iOS won't present a modal that is a sibling of an open one, so the
    // create form has to live inside the search modal.
    const { Modal } = jest.requireActual('react-native');
    const [searchModal] = UNSAFE_getAllByType(Modal);
    expect(within(searchModal).getByText('Create Ingredient')).toBeTruthy();
  });
});
