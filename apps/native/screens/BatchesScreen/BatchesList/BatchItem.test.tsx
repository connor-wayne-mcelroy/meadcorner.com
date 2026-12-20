import type { MeadBatch } from '@/api/batches';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { BatchItem } from './BatchItem';
import { BatchesToolbar } from './BatchesToolbar';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('expo-image', () => ({ Image: jest.requireActual('react-native').Image }));
jest.mock('@/screens/BatchDetails/hooks/useUnits', () => ({
  useUnits: () => ({ data: [{ id: 4, key: 'liters', abbreviation: 'L' }] }),
}));

const batch = {
  id: 14,
  name: 'Orange Blossom',
  startDate: '2026-10-01',
  gallons: 1,
  preferredVolumeUnitId: 4,
  fermentationCompleted: false,
} as MeadBatch;

it('shows a thumbnail only for a usable photo and retries when the photo changes', () => {
  const { rerender } = render(<BatchItem batch={batch} />);
  expect(screen.queryByRole('image')).toBeNull();
  rerender(<BatchItem batch={{ ...batch, latestPhoto: 'https://example.com/photo.jpg' }} />);
  fireEvent(screen.getByRole('image'), 'error');
  expect(screen.queryByRole('image')).toBeNull();
  rerender(<BatchItem batch={{ ...batch, latestPhoto: 'https://example.com/new.jpg' }} />);
  expect(screen.getByRole('image')).toBeTruthy();
});

it('preserves units, fermentation status and navigation without a photo', () => {
  render(<BatchItem batch={batch} />);
  expect(screen.getByText(/3\.8 L/)).toBeTruthy();
  expect(screen.getByText('Fermenting')).toBeTruthy();
  fireEvent.press(screen.getByText(batch.name));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/(app)/(batches)/[id]',
    params: { id: batch.id },
  });
});

it('keeps search and sort independent', () => {
  const sort = jest.fn(),
    search = jest.fn();
  render(<BatchesToolbar sort="date" query="orange" onSortChange={sort} onSearchChange={search} />);
  expect(screen.getByRole('radio', { checked: true, name: 'Sort by Newest' })).toBeTruthy();
  fireEvent.press(screen.getByText('Volume'));
  expect(sort).toHaveBeenCalledWith('volume');
  expect(search).not.toHaveBeenCalled();
  fireEvent.press(screen.getByLabelText('Clear search'));
  expect(search).toHaveBeenCalledWith('');
});
