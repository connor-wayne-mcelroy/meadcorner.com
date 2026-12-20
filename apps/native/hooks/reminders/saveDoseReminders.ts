import { Alert } from 'react-native';
import { addDoseReminders, type DoseStep } from './addDoseReminders';

/**
 * Runs after a calculator has added its schedule to the batch recipe: saves
 * the doses as reminders and tells the user about anything that didn't work.
 * A failed save offers a retry of the reminders alone, so the recipe
 * ingredients aren't added a second time. `noun` names the doses, e.g.
 * "TOSNA feedings".
 */
export async function saveDoseReminders(
  batch: { id: number; name: string },
  steps: DoseStep[],
  noun: string,
  attempt: { now: number } = { now: Date.now() },
): Promise<void> {
  try {
    const { notificationsAllowed, alertsMissed } = await addDoseReminders(batch, steps, attempt);
    if (!notificationsAllowed) {
      Alert.alert(
        'Notifications Disabled',
        `Your ${noun} are saved as reminders on the batch, but you won't get notified when they're due.`,
      );
    } else if (alertsMissed > 0) {
      Alert.alert(
        'Some Notifications Not Set',
        `Your ${noun} are saved as reminders on the batch, but ${alertsMissed === 1 ? 'one notification' : `${alertsMissed} notifications`} couldn't be scheduled. Check the batch's "Next up" list.`,
      );
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : `Couldn't save the ${noun} as reminders.`;
    Alert.alert(
      'Reminders Not Saved',
      `${reason}\n\nThe recipe was updated. Retry to save just the reminders.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Retry',
          // Same times as the first try, so the server can match any of
          // them it did save.
          onPress: () => void saveDoseReminders(batch, steps, noun, attempt),
        },
      ],
    );
  }
}
