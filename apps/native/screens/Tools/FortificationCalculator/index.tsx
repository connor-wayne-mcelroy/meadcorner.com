import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { SegmentedControl } from '@/components/ui/Actions';
import { Calculator, NumericField, useCalculation, WithPreferredUnits } from '../Calculator';
import {
  fortificationCalculatorSchema,
  fortificationCalculatorDefaults,
  type FortificationCalculatorData,
} from '@/schemas/fortificationCalculator';
import { solveResultingAbv, solveSpiritVolume } from './utils';

export function FortificationCalculator() {
  return <WithPreferredUnits>{(metric) => <Fortification metric={metric} />}</WithPreferredUnits>;
}

function Fortification({ metric }: { metric: boolean }) {
  const { control, watch, handleSubmit, reset, setValue, setError } =
    useForm<FortificationCalculatorData>({
      resolver: zodResolver(fortificationCalculatorSchema),
      defaultValues: { ...fortificationCalculatorDefaults, volumeUnit: metric ? 'L' : 'gal' },
    });
  const { result, setResult } = useCalculation(watch);
  const unit = watch('volumeUnit');
  const mode = watch('mode');
  const solveVolume = mode === 'solveSpirit';
  const calculate = handleSubmit((data) => {
    const { batchVolume, currentABV, spiritABV, volumeUnit } = data;
    const outcome =
      data.mode === 'solveSpirit'
        ? solveSpiritVolume(batchVolume, currentABV, spiritABV, data.targetABV!)
        : {
            kind: 'ok' as const,
            result: solveResultingAbv(batchVolume, currentABV, spiritABV, data.spiritVolume!),
          };
    if (outcome.kind !== 'ok') {
      setError('targetABV', { message: outcome.message });
      return;
    }
    const { spiritVol, newAbv, newVol } = outcome.result;
    setResult([
      ...(data.mode === 'solveSpirit'
        ? [['Spirit to add', spiritVol.toFixed(3) + ' ' + volumeUnit] as [string, string]]
        : []),
      ['Resulting ABV', newAbv.toFixed(2) + '%'],
      ['Total volume', newVol.toFixed(2) + ' ' + volumeUnit],
    ]);
  });
  return (
    <Calculator
      title="Calculate"
      description="Choose what to calculate when adding spirits."
      calculate={calculate}
      clear={() =>
        reset({ ...fortificationCalculatorDefaults, mode, volumeUnit: metric ? 'L' : 'gal' })
      }
      result={result}
      note="Estimates assume volumes add directly. Actual volume and ABV may vary. Adding spirits also dilutes residual sugar."
    >
      <SegmentedControl
        buttons={['Spirit to add', 'Resulting ABV']}
        selectedIndex={solveVolume ? 0 : 1}
        onPress={(i) => {
          if (i === (solveVolume ? 0 : 1)) return;
          reset({
            ...watch(),
            mode: i ? 'solveAbv' : 'solveSpirit',
            targetABV: undefined,
            spiritVolume: undefined,
          });
        }}
        style={{ marginBottom: 12 }}
      />
      <SegmentedControl
        buttons={['Gallons', 'Liters']}
        selectedIndex={unit === 'gal' ? 0 : 1}
        onPress={(i) => setValue('volumeUnit', i ? 'L' : 'gal')}
        style={{ marginBottom: 18 }}
      />
      <NumericField control={control} name="batchVolume" label={'Batch volume (' + unit + ')'} />
      <NumericField control={control} name="currentABV" label="Current ABV (%)" />
      <NumericField control={control} name="spiritABV" label="Spirit ABV (%)" />
      {solveVolume ? (
        <NumericField key="target" control={control} name="targetABV" label="Target ABV (%)" />
      ) : (
        <NumericField
          key="volume"
          control={control}
          name="spiritVolume"
          label={'Spirit to add (' + unit + ')'}
        />
      )}
    </Calculator>
  );
}
