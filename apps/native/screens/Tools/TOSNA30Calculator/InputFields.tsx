import type { Unit } from '@/api/units';
import { SegmentedControl } from '@/components/ui/Actions';
import { AppText } from '@/components/ui/Typography';
import type { Control } from 'react-hook-form';
import { DecimalField } from '../Calculator';
import { NUTRIENT_FACTORS } from './constants';
import type { TOSNA30CalculatorData } from './types';

interface Props {
  control: Control<TOSNA30CalculatorData>;
  volumeUnit?: Unit;
  selectedNutrientFactor: string;
  onNutrientFactorChange: (value: string) => void;
  onVolumeUnitChange: (unitId: number) => void;
  units: Unit[];
}
export function InputFields({
  control,
  volumeUnit,
  selectedNutrientFactor,
  onNutrientFactorChange,
  onVolumeUnitChange,
  units,
}: Props) {
  const volumes = units.filter((u) => u.key === 'gallons' || u.key === 'liters');
  return (
    <>
      {!!volumes.length && (
        <SegmentedControl
          style={{ marginBottom: 16 }}
          buttons={volumes.map((u) => u.name)}
          selectedIndex={volumes.findIndex((u) => u.id === volumeUnit?.id)}
          onPress={(i) => onVolumeUnitChange(volumes[i].id)}
        />
      )}
      <DecimalField
        control={control}
        name="batchVolume"
        label={'Batch volume (' + (volumeUnit?.abbreviation || 'L') + ')'}
      />
      <DecimalField
        control={control}
        name="originalGravity"
        label="Original gravity (OG)"
        placeholder="1.090"
      />
      <AppText variant="label">Yeast nutrient requirement</AppText>
      <SegmentedControl
        style={{ marginTop: 8, marginBottom: 20 }}
        buttons={NUTRIENT_FACTORS.map((f) => f.label)}
        selectedIndex={NUTRIENT_FACTORS.findIndex((f) => f.value === selectedNutrientFactor)}
        onPress={(i) => onNutrientFactorChange(NUTRIENT_FACTORS[i].value)}
      />
    </>
  );
}
