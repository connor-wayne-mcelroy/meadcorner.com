import { AddButton } from '@/components/ui/PageHeader';
import { type IngredientCategory } from '@/api/ingredientCategories';
import React, { useState } from 'react';

import { CreateIngredientModal } from './CreateIngredientModal';

interface CreateIngredientButtonProps {
  categories: IngredientCategory[];
}

export function CreateIngredientButton({ categories }: CreateIngredientButtonProps) {
  const [modalVisible, setModalVisible] = useState(false);

  const handlePress = () => {
    setModalVisible(true);
  };

  const handleClose = () => {
    setModalVisible(false);
  };

  return (
    <>
      <AddButton label="Create ingredient" onPress={handlePress} />
      <CreateIngredientModal visible={modalVisible} categories={categories} onClose={handleClose} />
    </>
  );
}
