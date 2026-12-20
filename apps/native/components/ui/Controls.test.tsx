import { AppThemeContext, themes } from '@/theme';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { ActionButton, Checkbox, SegmentedControl } from './Actions';
import { FormField, SearchField } from './Fields';
import { ListRow, RowTitle } from './Surfaces';

it('prevents duplicate actions while busy and retains the accessible name', () => {
  const onPress = jest.fn();
  render(<ActionButton title="Create batch" onPress={onPress} loading />);
  const action = screen.getByRole('button', { name: 'Create batch', busy: true });
  expect(action).toBeDisabled();
  fireEvent.press(action);
  expect(onPress).not.toHaveBeenCalled();
});

it('passes the selected index and respects disabled choices', () => {
  const onPress = jest.fn();
  const units = <SegmentedControl buttons={['°F', '°C']} selectedIndex={0} onPress={onPress} />;
  const { rerender } = render(units);
  expect(screen.getByRole('radio', { name: '°F', checked: true })).toBeTruthy();
  fireEvent.press(screen.getByText('°C'));
  expect(onPress).toHaveBeenCalledWith(1);
  rerender(React.cloneElement(units, { disabled: true }));
  fireEvent.press(screen.getByText('°C'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('clears controlled searches and exposes field errors', () => {
  const onChangeText = jest.fn();
  render(
    <>
      <SearchField value="berry" onChangeText={onChangeText} placeholder="Search" />
      <FormField label="Volume" error="Required" disabled />
    </>,
  );
  fireEvent.press(screen.getByLabelText('Clear search'));
  expect(onChangeText).toHaveBeenCalledWith('');
  expect(screen.getByLabelText('Volume')).toBeDisabled();
  expect(screen.getByRole('alert')).toHaveTextContent('Required');
});

it('uses the active palette for rows and supports checked and disabled states', () => {
  const onPress = jest.fn();
  render(
    <AppThemeContext.Provider value={themes.dark}>
      <ListRow onPress={onPress} disabled>
        <RowTitle>Yeast</RowTitle>
      </ListRow>
      <Checkbox checked title="Done" onPress={onPress} />
    </AppThemeContext.Provider>,
  );
  expect(screen.getByText('Yeast')).toHaveStyle({ color: themes.dark.colors.text });
  expect(screen.getByRole('button', { name: 'Yeast' })).toBeDisabled();
  expect(onPress).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('checkbox', { checked: true }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('keeps guidance separate from validation alerts', () => {
  const { rerender } = render(<FormField label="Bio" hint="0/280" />);
  expect(screen.getByText('0/280')).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
  rerender(<FormField label="Bio" hint="0/280" error="Too long" />);
  expect(screen.queryByText('0/280')).toBeNull();
  expect(screen.getByRole('alert')).toHaveTextContent('Too long');
});
