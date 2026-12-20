import { Alert } from 'react-native';
import { saveDoseReminders } from './saveDoseReminders';

jest.mock('./addDoseReminders', () => ({ addDoseReminders: jest.fn() }));

const { addDoseReminders } = jest.requireMock('./addDoseReminders') as { addDoseReminders: jest.Mock };

const batch = { id: 7, name: 'Traditional' };
const steps = [{ day: 1, message: 'Feed' }];

describe('saveDoseReminders', () => {
  let alert: jest.SpyInstance;
  beforeEach(() => {
    jest.clearAllMocks();
    alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });
  afterEach(() => alert.mockRestore());

  it('stays quiet when everything is saved and scheduled', async () => {
    addDoseReminders.mockResolvedValueOnce({ notificationsAllowed: true, alertsMissed: 0 });
    await saveDoseReminders(batch, steps, 'TOSNA feedings');
    expect(alert).not.toHaveBeenCalled();
  });

  it('says when notifications are off or some failed', async () => {
    addDoseReminders.mockResolvedValueOnce({ notificationsAllowed: false, alertsMissed: 0 });
    await saveDoseReminders(batch, steps, 'TOSNA feedings');
    expect(alert).toHaveBeenLastCalledWith('Notifications Disabled', expect.stringContaining('TOSNA feedings'));

    addDoseReminders.mockResolvedValueOnce({ notificationsAllowed: true, alertsMissed: 2 });
    await saveDoseReminders(batch, steps, 'TOSNA feedings');
    expect(alert).toHaveBeenLastCalledWith('Some Notifications Not Set', expect.stringContaining('2 notifications'));
  });

  it('offers a reminders-only retry with the same times', async () => {
    addDoseReminders.mockRejectedValueOnce(new Error('offline'));
    await saveDoseReminders(batch, steps, 'nutrient doses', { now: 1000 });
    expect(alert).toHaveBeenCalledWith('Reminders Not Saved', expect.stringContaining('offline'), expect.any(Array));

    const buttons = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    addDoseReminders.mockResolvedValueOnce({ notificationsAllowed: true, alertsMissed: 0 });
    buttons.find((b) => b.text === 'Retry')!.onPress!();
    expect(addDoseReminders).toHaveBeenLastCalledWith(batch, steps, { now: 1000 });
  });
});
