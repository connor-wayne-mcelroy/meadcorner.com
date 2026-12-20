import { FormModal } from '@/components/FormModal';
import { Icons } from '@/components/Icons';
import { useAuthContext } from '@/hooks/useAuthContext';
import { useModalVisibility } from '@/hooks/useModalVisibility';
import { journalPhotoTarget, takePendingPhoto } from '@/utils/pickPhoto';
import { useIsFocused } from '@react-navigation/native';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import React, { useEffect, useState } from 'react';
import { AppState, StyleSheet, TouchableOpacity } from 'react-native';
import { ActionSelectorSheet, SelectorAction } from './ActionSelectorSheet';
import { CreateBottlingForm } from './CreateBottlingForm';
import { CreateIngredientForm } from './CreateIngredientForm';
import { CreateNoteForm } from './CreateNoteForm';
import { CreatePhotoForm } from './CreatePhotoForm';
import { CreatePhReadingForm } from './CreatePhReadingForm';
import { CreateTemperatureReadingForm } from './CreateTemperatureReadingForm';
import { CreateReadingForm } from './CreateReadingForm';
import { CreateStepFeedForm } from './CreateStepFeedForm';
import { CreateTastingNoteForm } from './CreateTastingNoteForm';

const entries = [
  { id: 'ingredient', icon: Icons.ingredients, label: 'Ingredient', Form: CreateIngredientForm },
  { id: 'tasting', icon: Icons.star, label: 'Tasting Note', Form: CreateTastingNoteForm },
  { id: 'reading', icon: Icons.reading, label: 'SG Reading', Form: CreateReadingForm },
  { id: 'step-feed', icon: Icons.reading, label: 'Step Feeding', Form: CreateStepFeedForm },
  { id: 'ph-reading', icon: Icons.science, label: 'pH Reading', Form: CreatePhReadingForm },
  {
    id: 'temperature-reading',
    icon: Icons.temperature,
    label: 'Temperature',
    Form: CreateTemperatureReadingForm,
  },
  { id: 'photo', icon: Icons.photos, label: 'Photo', Form: CreatePhotoForm },
  { id: 'bottling', icon: Icons.bottle, label: 'Bottling', Form: CreateBottlingForm },
  { id: 'note', icon: Icons.note, label: 'Note', Form: CreateNoteForm },
] as const;
type Entry = (typeof entries)[number];

interface ExpandableFABProps {
  batchId: number;
}

export function ExpandableFAB({ batchId }: ExpandableFABProps) {
  const theme = useAppTheme();

  const selectorModal = useModalVisibility();
  const [entry, setEntry] = useState<Entry | null>(null);
  const [recoveredPhotoUri, setRecoveredPhotoUri] = useState<string | null>(null);

  const uid = useAuthContext().user?.uid;
  const isFocused = useIsFocused();

  // If Android destroyed the app while the camera or picker was open for a
  // photo in this batch's journal, the capture is waiting as a pending result.
  // Reopen the photo form with it so the person doesn't have to take it again.
  // Checked while the Journal tab is in front: on focus, and again whenever the
  // app returns to the foreground in case the result arrived after the first
  // check. A check that finishes after the tab lost focus leaves the photo for
  // the next one.
  useEffect(() => {
    if (!uid || !isFocused) return;
    const target = journalPhotoTarget(uid, batchId);
    let active = true;
    const check = () => {
      takePendingPhoto(target, () => active).then((uri) => {
        if (!uri) return;
        setRecoveredPhotoUri(uri);
        setEntry(entries.find((e) => e.id === 'photo') ?? null);
      });
    };
    check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [uid, batchId, isFocused]);

  const close = () => {
    setEntry(null);
    setRecoveredPhotoUri(null);
  };
  const actions: SelectorAction[] = entries.map(({ id, icon, label }, index) => ({
    id,
    icon,
    label,
    onPress: () => {
      selectorModal.close();
      // Avoid opening two native modals in the same frame.
      requestAnimationFrame(() => setEntry(entries[index]));
    },
  }));
  const Form = entry?.Form;
  return (
    <>
      <TouchableOpacity
        style={[styles.mainButton, { backgroundColor: theme.colors.primary }]}
        onPress={selectorModal.open}
        accessibilityRole="button"
        accessibilityLabel="Add journal entry"
      >
        <Icon name="add" type="material" size={24} color={theme.colors.onPrimary} />
      </TouchableOpacity>

      <FormModal visible={selectorModal.isVisible} onClose={selectorModal.close}>
        <ActionSelectorSheet actions={actions} onClose={selectorModal.close} />
      </FormModal>

      {Form && (
        <FormModal visible onClose={close}>
          <Form
            batchId={batchId}
            onClose={close}
            {...(entry?.id === 'photo' ? { initialPhotoUri: recoveredPhotoUri } : {})}
          />
        </FormModal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  mainButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
});
