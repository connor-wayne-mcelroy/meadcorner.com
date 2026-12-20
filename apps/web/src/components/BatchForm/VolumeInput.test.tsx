import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { FormProvider, useForm } from 'react-hook-form';
import { VolumeInput } from './VolumeInput';
vi.mock('../../pages/batch-details/useUnits', () => ({
  useUnits: () => ({
    data: [
      { id: 1, key: 'gallons', name: 'Gallons', abbreviation: 'gal' },
      { id: 2, key: 'liters', name: 'Liters', abbreviation: 'L' },
    ],
  }),
}));
function Form() {
  const form = useForm({ defaultValues: { gallons: 1, preferredVolumeUnitId: 1 } });
  return (
    <FormProvider {...form}>
      <VolumeInput isPending={false} />
      <output>{form.watch('gallons')}</output>
    </FormProvider>
  );
}
it('converts the displayed value without changing the stored volume', async () => {
  const user = userEvent.setup();
  render(<Form />);
  const input = screen.getByRole('textbox');
  await user.clear(input);
  await user.type(input, '1,250');
  expect(input).toHaveValue('1,250');
  await user.click(screen.getByRole('combobox'));
  await user.click(screen.getByRole('option', { name: 'Liters (L)' }));
  expect(input).toHaveValue('4.7318');
  expect(screen.getByRole('status')).toHaveTextContent('1.25');
});
