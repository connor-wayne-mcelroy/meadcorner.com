import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { SegmentedControl } from '@/components/ui/Actions';
import { Calculator, NumericField, useCalculation, WithPreferredUnits } from '../Calculator';
import {
  backsweeteningCalculatorSchema,
  backsweeteningCalculatorDefaults,
  type BacksweeteningCalculatorData,
} from '@/schemas/backsweeteningCalculator';
import { litersToGallons } from '@/utils/volumeUtils';
import {
  calculateHoneyNeeded,
  calculateNewABV,
  formatHoneyVolume,
  formatHoneyWeight,
  getSweetnessClassification,
} from './utils';

export function BacksweeteningCalculator() {
  return <WithPreferredUnits>{(metric) => <Backsweetening metric={metric} />}</WithPreferredUnits>;
}

function Backsweetening({ metric }: { metric: boolean }) {
  const { control, watch, handleSubmit, reset, setValue } = useForm<BacksweeteningCalculatorData>({
    resolver: zodResolver(backsweeteningCalculatorSchema),
    defaultValues: { ...backsweeteningCalculatorDefaults, volumeUnit: metric ? 'L' : 'gal' },
  });
  const { result, setResult } = useCalculation(watch);
  const unit = watch('volumeUnit');
  const calculate = handleSubmit(
    ({ batchVolume, currentGravity, desiredFinalGravity, currentABV, volumeUnit }) => {
      const liters = volumeUnit === 'L';
      const gallons = liters ? litersToGallons(batchVolume) : batchVolume;
      const { honeyWeightLbs, honeyVolumeGal, newGravity } = calculateHoneyNeeded(
        gallons,
        currentGravity,
        desiredFinalGravity
      );
      const abv =
        currentABV === undefined ? undefined : calculateNewABV(currentABV, gallons, honeyVolumeGal);
      setResult([
        ['Honey to add', formatHoneyWeight(honeyWeightLbs, liters)],
        ['Honey volume', formatHoneyVolume(honeyVolumeGal, liters)],
        ['Final gravity', newGravity.toFixed(3)],
        ...(abv === undefined ? [] : [['New ABV', abv.toFixed(2) + '%'] as [string, string]]),
        ['Sweetness', getSweetnessClassification(newGravity)],
      ]);
    }
  );
  return (
    <Calculator
      title="Calculate"
      description="Estimate the honey needed to reach your desired sweetness."
      calculate={calculate}
      clear={() => reset()}
      result={result}
      note="Add honey gradually and check gravity as you go. The ABV estimate assumes fermentation does not restart."
    >
      <SegmentedControl
        buttons={['Gallons', 'Liters']}
        selectedIndex={unit === 'gal' ? 0 : 1}
        onPress={(i) => setValue('volumeUnit', i ? 'L' : 'gal')}
        style={{ marginBottom: 18 }}
      />
      <NumericField control={control} name="batchVolume" label={'Batch volume (' + unit + ')'} />
      <NumericField control={control} name="currentGravity" label="Current gravity" />
      <NumericField control={control} name="desiredFinalGravity" label="Target gravity" />
      <NumericField control={control} name="currentABV" label="Current ABV (%, optional)" />
    </Calculator>
  );
}
