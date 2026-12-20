import { render, screen, fireEvent, act } from '@testing-library/react-native';
import { ProfileSettings } from './ProfileSettings';
import { checkUsernameAvailable } from '@/api/profiles';

let mockProfile = {
  displayName: 'Orchard',
  username: 'orchard',
  bio: '',
  preferredVolumeUnitId: 1,
};
jest.mock('@/hooks/useMe', () => ({ useMe: () => ({ data: mockProfile }) }));
jest.mock('./useUpdateMe', () => ({ useUpdateMe: () => ({ isPending: false }) }));
jest.mock('@/api/profiles', () => ({ checkUsernameAvailable: jest.fn() }));
jest.mock('@/utils/pickPhoto', () => ({}));
jest.mock('@/utils/uploadImage', () => ({}));
jest.mock('expo-image-picker', () => ({}));

it('keeps a profile draft when a preference update refreshes the user', () => {
  const view = render(<ProfileSettings />);
  fireEvent.changeText(screen.getByLabelText('Bio'), 'Draft notes');
  mockProfile = { ...mockProfile, preferredVolumeUnitId: 2 };
  view.rerender(<ProfileSettings />);
  expect(screen.getByLabelText('Bio').props.value).toBe('Draft notes');
});
it('ignores a username response after the user edits the field again', async () => {
  jest.useFakeTimers();
  try {
    let resolve!: (value: boolean) => void;
    jest.mocked(checkUsernameAvailable).mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      })
    );
    render(<ProfileSettings />);
    fireEvent.changeText(screen.getByLabelText('Username'), 'newname');
    act(() => jest.advanceTimersByTime(401));
    expect(checkUsernameAvailable).toHaveBeenCalledWith('newname');
    fireEvent.changeText(screen.getByLabelText('Username'), 'orchard');
    await act(async () => {
      resolve(false);
    });
    expect(screen.queryByText('Username taken')).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});
