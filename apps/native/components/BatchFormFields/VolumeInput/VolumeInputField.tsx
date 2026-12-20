import type { CreateMeadBatch } from '@/schemas/batch';
import { useUnits } from '@/screens/BatchDetails/hooks/useUnits';
import { parseVolumeDraft, volumeText, type VolumeDraft } from '@meadcorner/brewing/volumeDraft';
import { useAppTheme } from '@/theme';
import { FormField } from '@/components/ui/Fields';
import React, { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

interface VolumeInputFieldProps {
  isPending: boolean;
}

export function VolumeInputField({ isPending }: VolumeInputFieldProps) {
  const { control, watch } = useFormContext<CreateMeadBatch>();
  const { data: units = [] } = useUnits();
  const theme = useAppTheme();
  const gallons = watch('gallons');
  const preferredVolumeUnitId = watch('preferredVolumeUnitId');

  // Get currently selected unit
  const selectedUnit = units.find((unit) => unit.id === preferredVolumeUnitId);

  const [draft, setDraft] = useState<VolumeDraft>();
  const inputValue = volumeText(gallons, selectedUnit, draft);
  const handleInputChange = (text: string, onChange: (value: number | undefined) => void) => {
    const next = parseVolumeDraft(text, selectedUnit);
    if (!next) return;
    setDraft(next);
    onChange(next.gallons);
  };
  return (
    <View style={styles.volumeInput}>
      <Controller
        name="gallons"
        control={control}
        render={({ field: { onChange }, fieldState: { error } }) => (
          <FormField
            label="Volume *"
            accessibilityLabel={
              selectedUnit ? 'Estimated volume in ' + selectedUnit.name : 'Estimated volume'
            }
            keyboardType="decimal-pad"
            value={inputValue}
            onChangeText={(text) => handleInputChange(text, onChange)}
            editable={!isPending}
            error={error?.message}
            containerStyle={styles.inputContainer}
            style={{ color: theme.colors.text }}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  volumeInput: {
    flex: 2,
  },
  inputContainer: {
    marginBottom: 0,
  },
});
