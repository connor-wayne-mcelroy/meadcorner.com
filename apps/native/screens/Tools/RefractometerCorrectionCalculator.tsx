import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Calculator, DecimalField, useCalculation } from './Calculator';
import {
  refractometerCorrectionSchema,
  refractometerCorrectionDefaults,
} from '@/schemas/refractometerCorrection';
import { correctReading } from './gravity';

export function RefractometerCorrectionCalculator() {
  const { control, watch, handleSubmit, reset } = useForm({
    resolver: zodResolver(refractometerCorrectionSchema),
    defaultValues: refractometerCorrectionDefaults,
  });
  const { result, setResult } = useCalculation(watch);
  const calculate = handleSubmit((data) => {
    const { og, fg, abv, attenuation } = correctReading(data);
    setResult([
      ['Corrected gravity', fg.toFixed(3)],
      ['Original gravity', og.toFixed(3)],
      ['Estimated ABV', abv.toFixed(2) + '%'],
      ['Apparent attenuation', attenuation.toFixed(1) + '%'],
    ]);
  });
  return (
    <Calculator
      title="Correct reading"
      description="Adjust refractometer readings for alcohol during fermentation."
      calculate={calculate}
      clear={() => reset()}
      result={result}
      note="The Novotný correction uses a factor of 1.00–1.02 for mead or wine and about 1.04 for wort."
    >
      <DecimalField control={control} name="brixWRI_OG" label="Original reading (°Bx)" />
      <DecimalField control={control} name="brixWRI_current" label="Current reading (°Bx)" />
      <DecimalField control={control} name="correctionFactor" label="Correction factor" />
    </Calculator>
  );
}
