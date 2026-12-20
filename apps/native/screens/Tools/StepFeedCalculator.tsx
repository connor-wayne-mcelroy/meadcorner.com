import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  Calculator,
  DecimalField,
  useCalculation,
  HoneyUnits,
  WithPreferredUnits,
} from './Calculator';
import {
  stepFeedCalculatorSchema,
  type StepFeedCalculatorData,
} from '@/schemas/stepFeedCalculator';
import { decimal } from '@/utils/decimal';
import { gallons } from './gravity';
import { buildPlan } from './stepFeed';

export function StepFeedCalculator() {
  return <WithPreferredUnits>{(metric) => <Planner metric={metric} />}</WithPreferredUnits>;
}

function Planner({ metric }: { metric: boolean }) {
  const { control, watch, handleSubmit, reset, setValue, setError } =
    useForm<StepFeedCalculatorData>({
      resolver: zodResolver(stepFeedCalculatorSchema),
      defaultValues: {
        startingVolume: '',
        startingOg: '1.090',
        targetAbv: '14',
        numberOfSteps: '3',
        weightUnit: metric ? 'kg' : 'lbs',
        volumeUnit: metric ? 'L' : 'gal',
      },
    });
  const { result, setResult } = useCalculation(watch);
  const calculate = handleSubmit((data) => {
    const plan = buildPlan({
      startingVolumeGal: gallons(data.startingVolume, data.volumeUnit),
      startingOg: decimal(data.startingOg),
      targetAbv: decimal(data.targetAbv),
      numberOfSteps: decimal(data.numberOfSteps),
      weightUnit: data.weightUnit,
    });
    if (!plan.steps.length) {
      setError('targetAbv', {
        message: 'The starting gravity already covers this target. No feeds needed.',
      });
      return;
    }
    const weight = (n: number) => n.toFixed(2) + ' ' + data.weightUnit;
    setResult([
      ['Total honey', weight(plan.totalHoney)],
      ['Initial honey', weight(plan.initialHoney)],
      ['Projected ABV', plan.projectedABV.toFixed(2) + '%'],
      ...plan.steps.map((step): [string, string] => [
        'Step ' + step.stepNumber + ' · ' + weight(step.honeyToAdd),
        step.preFeedingTargetSg.toFixed(3) + ' → ' + step.postFeedingTargetSg.toFixed(3),
      ]),
    ]);
  });
  return (
    <Calculator
      title="Plan step feeds"
      description="Estimate honey additions and gravity before and after each feed."
      calculate={calculate}
      clear={() => reset()}
      result={result}
      note="Assumes 35 gravity points per pound per gallon and a finish at 1.000. Log actual readings before and after each addition."
    >
      <HoneyUnits
        weight={watch('weightUnit')}
        volume={watch('volumeUnit')}
        onWeight={(u) => setValue('weightUnit', u)}
        onVolume={(u) => setValue('volumeUnit', u)}
      />
      <DecimalField
        control={control}
        name="startingVolume"
        label={'Starting volume (' + watch('volumeUnit') + ')'}
      />
      <DecimalField control={control} name="startingOg" label="Starting gravity" />
      <DecimalField control={control} name="targetAbv" label="Target ABV (%)" />
      <DecimalField control={control} name="numberOfSteps" label="Number of steps" />
    </Calculator>
  );
}
