import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { decimal } from '@/utils/decimal';
import { Calculator, DecimalField, useCalculation } from './Calculator';
import { SegmentedControl } from '@/components/ui/Actions';
import { brixCalculatorSchema, type BrixCalculatorData } from '@/schemas/brixCalculator';
import { brixToGravity, gravityToBrix } from './gravity';

export function BrixCalculator() {
  const { control, watch, handleSubmit, reset } = useForm<BrixCalculatorData>({
    resolver: zodResolver(brixCalculatorSchema),
    defaultValues: { from: 'brix', reading: '' },
  });
  const { result, setResult } = useCalculation(watch);
  const from = watch('from');
  const brix = from === 'brix';
  const calculate = handleSubmit(({ reading, from }) => {
    const value = decimal(reading);
    setResult(
      from === 'brix'
        ? [['Specific gravity', brixToGravity(value).toFixed(4)]]
        : [['Brix', gravityToBrix(value).toFixed(2) + ' °Bx']]
    );
  });
  return (
    <Calculator
      title={brix ? 'Convert to SG' : 'Convert to Brix'}
      description="Choose the reading you have."
      calculate={calculate}
      clear={() => reset({ from, reading: '' })}
      result={result}
    >
      <SegmentedControl
        style={{ marginBottom: 18 }}
        buttons={['Brix', 'Specific gravity']}
        selectedIndex={brix ? 0 : 1}
        onPress={(i) => {
          if (i !== (brix ? 0 : 1)) reset({ from: i ? 'sg' : 'brix', reading: '' });
        }}
      />
      <DecimalField
        control={control}
        name="reading"
        label={brix ? 'Brix (°Bx)' : 'Specific gravity (SG)'}
        placeholder={brix ? '22' : '1.092'}
      />
    </Calculator>
  );
}
