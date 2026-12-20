import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  Calculator,
  DecimalField,
  useCalculation,
  HoneyUnits,
  WithPreferredUnits,
} from './Calculator';
import { ogCalculatorSchema, type OGCalculatorData } from '@/schemas/ogCalculator';
import { estimateGravity } from './gravity';

export function OGCalculator() {
  return <WithPreferredUnits>{(metric) => <Estimate metric={metric} />}</WithPreferredUnits>;
}

function Estimate({ metric }: { metric: boolean }) {
  const { control, watch, handleSubmit, reset, setValue, setError } = useForm<OGCalculatorData>({
    resolver: zodResolver(ogCalculatorSchema),
    defaultValues: {
      honeyWeight: '',
      waterVolume: '',
      weightUnit: metric ? 'kg' : 'lbs',
      volumeUnit: metric ? 'L' : 'gal',
    },
  });
  const { result, setResult } = useCalculation(watch);
  const calculate = handleSubmit((data) => {
    const { og, brix, potentialAbv } = estimateGravity(data);
    if (!Number.isFinite(og)) {
      setError('waterVolume', { message: 'Check the amount and units.' });
      return;
    }
    if (og > 1.2) {
      setResult([
        ['Original gravity', og.toFixed(3)],
        ['Brix and ABV', 'Outside estimate range'],
      ]);
      return;
    }
    setResult([
      ['Original gravity', og.toFixed(3)],
      ['Brix', brix.toFixed(2) + ' °Bx'],
      ['Potential ABV', potentialAbv.toFixed(2) + '%'],
    ]);
  });
  return (
    <Calculator
      title="Calculate OG"
      description="Estimate original gravity from honey weight and water volume."
      calculate={calculate}
      clear={() => reset()}
      result={result}
      note="Estimates assume 35 gravity points per pound per gallon and a final gravity of 1.000. Check with a hydrometer."
    >
      <HoneyUnits
        weight={watch('weightUnit')}
        volume={watch('volumeUnit')}
        onWeight={(u) => setValue('weightUnit', u)}
        onVolume={(u) => setValue('volumeUnit', u)}
      />
      <DecimalField
        control={control}
        name="honeyWeight"
        label={'Honey weight (' + watch('weightUnit') + ')'}
      />
      <DecimalField
        control={control}
        name="waterVolume"
        label={'Water volume (' + watch('volumeUnit') + ')'}
      />
    </Calculator>
  );
}
