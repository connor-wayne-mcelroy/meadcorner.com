import type { Reminder } from '@/api/reminders';
import { useBatch } from '@/hooks/useBatch';
import { useReminders, useUpdateReminder } from '@/hooks/reminders/useReminders';
import { useAppTheme } from '@/theme';
import { Checkbox, ActionButton } from '@/components/ui/Actions';
import { AppText } from '@/components/ui/Typography';
import { Section } from '@/components/ui/Surfaces';
import { Icon } from '@/components/ui/Icon';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { ReminderModal } from './ReminderModal';
import { dueLabel, isOverdue } from './reminderDates';

interface NextUpProps {
  batchId: number;
}

// Compact list of a batch's open reminders, soonest first, with done ones
// tucked behind a toggle. Tap a reminder to edit or delete it.
export function NextUp({ batchId }: NextUpProps) {
  const theme = useAppTheme();
  const { data: batch } = useBatch(batchId);
  const { data: reminders = [], isPending, error } = useReminders(batchId, batch?.name);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Reminder | undefined>();
  const [showDone, setShowDone] = useState(false);
  const updateMutation = useUpdateReminder(batchId, batch?.name);

  const open = reminders.filter((r) => !r.isComplete);
  const done = reminders.filter((r) => r.isComplete);

  const openModal = (reminder?: Reminder) => {
    setEditing(reminder);
    setModalVisible(true);
  };

  const toggleDone = (reminder: Reminder) => {
    updateMutation.mutate(
      { id: reminder.id, data: { isComplete: !reminder.isComplete } },
      { onError: (err) => Alert.alert('Couldn’t update the reminder', err.message) },
    );
  };

  const renderRow = (reminder: Reminder) => {
    const overdue = !reminder.isComplete && isOverdue(reminder.remindDate);
    return (
      <View key={reminder.id} style={styles.row}>
        <Checkbox
          checked={reminder.isComplete}
          onPress={() => toggleDone(reminder)}
          disabled={updateMutation.isPending}
          style={styles.checkbox}
          accessibilityLabel={`Mark ${reminder.message} ${reminder.isComplete ? 'not done' : 'done'}`}
        />
        <Pressable
          style={styles.rowText}
          onPress={() => openModal(reminder)}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${reminder.message}`}
        >
          <AppText
            style={[
              styles.message,
              { color: reminder.isComplete ? theme.colors.faint : theme.colors.text },
              reminder.isComplete && styles.doneMessage,
            ]}
          >
            {reminder.message}
          </AppText>
          <AppText style={[styles.due, { color: overdue ? theme.colors.error : theme.colors.muted }, overdue && styles.overdue]}>
            {reminder.isComplete ? 'Done' : dueLabel(reminder.remindDate)}
          </AppText>
        </Pressable>
      </View>
    );
  };

  return (
    <Section style={{marginHorizontal:16}}>
      <View style={styles.header}>
        <Icon name="event" type="material" size={20} color={theme.colors.primary} style={styles.headerIcon} />
        <AppText style={[styles.title, { color: theme.colors.text }]}>Next up</AppText>
        <ActionButton
          title="Add"
          variant="clear"
          compact
          icon={<Icon name="add" type="material" size={18} color={theme.colors.primary} />}
          onPress={() => openModal()}
          accessibilityLabel="Add reminder"
        />
      </View>

      {isPending && <ActivityIndicator color={theme.colors.primary} />}
      {error && <AppText style={{ color: theme.colors.error }}>Couldn’t load reminders.</AppText>}

      {!isPending && !error && open.length === 0 && (
        <AppText style={[styles.empty, { color: theme.colors.muted }]}>
          Nothing scheduled. Add a reminder to rack, check gravity or bottle.
        </AppText>
      )}

      {open.map(renderRow)}

      {done.length > 0 && (
        <>
          <ActionButton
            title={showDone ? 'Hide done' : `Show done (${done.length})`}
            variant="clear"
            compact
            titleStyle={{ color: theme.colors.muted }}
            containerStyle={styles.doneToggle}
            onPress={() => setShowDone((v) => !v)}
          />
          {showDone && done.map(renderRow)}
        </>
      )}

      <ReminderModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        batchId={batchId}
        batchName={batch?.name}
        reminder={editing}
      />
    </Section>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  headerIcon: { marginRight: 8 },
  title: { fontSize: 18, fontWeight: '700', flex: 1 },
  empty: { fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center' },
  checkbox: { padding: 0, marginLeft: 0, marginRight: 4, backgroundColor: 'transparent' },
  rowText: { flex: 1, paddingVertical: 6 },
  message: { fontSize: 15 },
  doneMessage: { textDecorationLine: 'line-through' },
  due: { fontSize: 13, marginTop: 2 },
  overdue: { fontWeight: '600' },
  doneToggle: { alignSelf: 'flex-start' },
});
