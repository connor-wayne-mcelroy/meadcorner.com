import { SegmentedControl } from '@/components/ui/Actions';
import type { CreateMeadBatch, UpdateMeadBatch } from '@/schemas/batch';
import type { Unit } from '@/api/units';
import { useUnits } from '@/screens/BatchDetails/hooks/useUnits';
import { useAppTheme } from '@/theme';
import { useFormContext, useWatch } from 'react-hook-form';
import { Text, View } from 'react-native';

interface UnitToggleProps {
  isPending: boolean;
}

export function UnitToggle({ isPending }: UnitToggleProps) {
  const theme = useAppTheme();
  const { control, setValue } = useFormContext<CreateMeadBatch | UpdateMeadBatch>();
  const { data: units = [] } = useUnits();

  // Watch the current values
  const preferredVolumeUnitId = useWatch({ control, name: 'preferredVolumeUnitId' });

  // Filter to only volume units
  const volumeUnits = units.filter((unit: Unit) => unit.key === 'gallons' || unit.key === 'liters');

  return (
    <View style={{ flex: 1, minWidth: 108 }}>
      <Text style={{ color: theme.colors.text, fontWeight: '600', fontSize: 15, marginBottom: 6 }}>
        Unit
      </Text>
      <SegmentedControl
        buttons={volumeUnits.map((unit) => unit.abbreviation || unit.name)}
        selectedIndex={volumeUnits.findIndex((unit) => unit.id === preferredVolumeUnitId)}
        onPress={(index) =>
          setValue('preferredVolumeUnitId', volumeUnits[index].id, { shouldDirty: true })
        }
        disabled={isPending}
        style={{ minHeight: 48 }}
      />
    </View>
  );
}
