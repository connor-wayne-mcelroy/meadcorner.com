import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { decimal } from '@/utils/decimal';
import { Calculator, DecimalField, useCalculation } from './Calculator';
import { abvCalculatorSchema, abvCalculatorDefaults } from '@/schemas/abvCalculator';
import { calculateABV } from '@meadcorner/brewing/gravity';
import { sweetness } from './gravity';

export function ABVCalculator() {
  const { control, watch, handleSubmit, reset } = useForm({
    resolver: zodResolver(abvCalculatorSchema),
    defaultValues: abvCalculatorDefaults,
  });
  const { result, setResult } = useCalculation(watch);
  const calculate = handleSubmit(({ og, fg }) => {
    const final = decimal(fg);
    setResult([
      ['Estimated ABV', calculateABV(decimal(og), final).toFixed(2) + '%'],
      ['Sweetness', sweetness(final)],
    ]);
  });
  return (
    <Calculator
      title="Calculate ABV"
      description="Estimate alcohol and sweetness from two gravity readings."
      calculate={calculate}
      clear={() => reset()}
      result={result}
    >
      <DecimalField control={control} name="og" label="Original gravity (OG)" placeholder="1.090" />
      <DecimalField control={control} name="fg" label="Final gravity (FG)" placeholder="1.010" />
    </Calculator>
  );
}
