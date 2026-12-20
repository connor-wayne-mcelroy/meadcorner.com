import { fireEvent, render, screen } from '@testing-library/react-native';
import { ABVCalculator } from './ABVCalculator';
import { OGCalculator } from './OGCalculator';
import { BrixCalculator } from './BrixCalculator';
import { FortificationCalculator } from './FortificationCalculator';
import { BacksweeteningCalculator } from './BacksweeteningCalculator';
import { StepFeedCalculator } from './StepFeedCalculator';
import { RefractometerCorrectionCalculator } from './RefractometerCorrectionCalculator';

jest.mock('@/hooks/useMe', () => ({ useMe: () => ({ data: { preferredVolumeUnitId: 2 } }) }));
jest.mock('@/screens/BatchDetails/hooks/useUnits', () => ({
  useUnits: () => ({ data: [{ id: 2, key: 'liters' }] }),
}));

const fill = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const press = (title: string) => fireEvent.press(screen.getByText(title));

it('clears stale ABV when either reading changes', async () => {
  render(<ABVCalculator />);
  fill('Original gravity (OG)', '1,090');
  fill('Final gravity (FG)', '1.010');
  press('Calculate ABV');
  expect(await screen.findByText('10.50%')).toBeTruthy();
  fill('Final gravity (FG)', '1.011');
  expect(screen.queryByText('10.50%')).toBeNull();
});
it('clears Brix input and output on direction change', async () => {
  render(<BrixCalculator />);
  fill('Brix (°Bx)', '0');
  press('Convert to SG');
  expect(await screen.findByText('1.0000')).toBeTruthy();
  fireEvent.press(screen.getByRole('radio', { name: 'Specific gravity' }));
  expect(screen.queryByText('1.0000')).toBeNull();
  expect(screen.getByLabelText('Specific gravity (SG)').props.value).toBe('');
});
it('respects preferred units, invalidates estimates on unit change and resets inputs', async () => {
  render(<OGCalculator />);
  fill('Honey weight (kg)', '1,36');
  fill('Water volume (L)', '3,785');
  press('Calculate OG');
  expect(await screen.findByText('1.105')).toBeTruthy();
  press('lbs');
  expect(screen.queryByText('1.105')).toBeNull();
  press('Clear');
  expect(screen.getByLabelText('Honey weight (kg)').props.value).toBe('');
});
it('resets numeric inputs and results in fortification', async () => {
  render(<FortificationCalculator />);
  fill('Batch volume (L)', '3,5');
  fill('Current ABV (%)', '10');
  fill('Spirit ABV (%)', '40');
  fill('Target ABV (%)', '15');
  press('Calculate');
  expect(await screen.findByText('15.00%')).toBeTruthy();
  press('Clear');
  expect(screen.getByLabelText('Batch volume (L)').props.value).toBe('');
  expect(screen.queryByText('15.00%')).toBeNull();
});
it('discards a previous calculation when the volume unit changes', async () => {
  render(<BacksweeteningCalculator />);
  fill('Batch volume (L)', '3,5');
  fill('Current gravity', '1.000');
  fill('Target gravity', '1.012');
  press('Calculate');
  expect(await screen.findByText('Honey to add')).toBeTruthy();
  press('Gallons');
  expect(screen.queryByText('Honey to add')).toBeNull();
});
it('reports fractional step counts at the field', async () => {
  render(<StepFeedCalculator />);
  fill('Starting volume (L)', '4');
  fill('Number of steps', '1.5');
  press('Plan step feeds');
  expect(await screen.findByText(/whole steps/)).toBeTruthy();
});
it('applies correction and clears the output after editing', async () => {
  render(<RefractometerCorrectionCalculator />);
  fill('Original reading (°Bx)', '21');
  fill('Current reading (°Bx)', '10');
  press('Correct reading');
  expect(await screen.findByText('Corrected gravity')).toBeTruthy();
  fill('Correction factor', '1.04');
  expect(screen.queryByText('Corrected gravity')).toBeNull();
});
