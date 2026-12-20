import React from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { fireEvent, render } from '@testing-library/react-native';
import { VolumeInput } from './index';
jest.mock('@/screens/BatchDetails/hooks/useUnits', () => ({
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
    </FormProvider>
  );
}
it('preserves incomplete decimals and precise input through unit changes', () => {
  const ui = render(<Form />);
  const input = ui.getByLabelText('Estimated volume in Gallons');
  for (const text of ['1,', '1,250']) {
    fireEvent.changeText(input, text);
    expect(input.props.value).toBe(text);
  }
  fireEvent.press(ui.getByText('L'));
  expect(ui.getByDisplayValue('4.7318')).toBeTruthy();
  fireEvent.press(ui.getByText('gal'));
  expect(input.props.value).toBe('1,250');
  fireEvent.changeText(input, '');
  expect(input.props.value).toBe('');
});
