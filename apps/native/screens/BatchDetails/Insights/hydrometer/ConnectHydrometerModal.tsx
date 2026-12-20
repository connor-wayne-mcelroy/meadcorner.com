import { PreferenceSwitch } from '@/components/ui/Actions';
import { DatePicker } from '@/components/DatePicker';
import { SheetModal } from '@/components/SheetModal';
import { useAttachHydrometer, useBackfillPreview, useHydrometers } from '@/hooks/hydrometers/useHydrometers';
import { fromNow } from '@/utils/hydrometers';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { Icon } from '@/components/ui/Icon';
import dayjs from 'dayjs';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

// The API keeps unattached readings for 30 days; stay a little inside that.
const BACKFILL_WINDOW_DAYS = 29;

interface Props {
  visible: boolean;
  onClose: () => void;
  batch: { id: number; name: string; startDate: string };
}

// Default start for earlier readings: the batch start, or 29 days back,
// whichever is later. The user can pick another day in that window.
function defaultBackfillStart(batchStart: string): string {
  const earliest = dayjs().subtract(BACKFILL_WINDOW_DAYS, 'day');
  const start = dayjs(batchStart);
  return (start.isAfter(earliest) ? start : earliest).toISOString();
}

export function ConnectHydrometerModal({ visible, onClose, batch }: Props) {
  const theme = useAppTheme();
  const { data: hydrometers, isPending } = useHydrometers({ poll: false });
  const attach = useAttachHydrometer();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [includeEarlier, setIncludeEarlier] = useState(false);
  const [from, setFrom] = useState(() => defaultBackfillStart(batch.startDate));

  const active = useMemo(() => hydrometers?.filter((h) => !h.archivedAt) ?? [], [hydrometers]);
  const selected = active.find((h) => h.id === selectedId) ?? null;
  // A hydrometer feeding another batch can't bring earlier readings along:
  // they belong to that batch, and the API refuses the overlap.
  const canBackfill = selected !== null && selected.currentAttachment === null;
  const wantsBackfill = includeEarlier && canBackfill;
  const preview = useBackfillPreview(wantsBackfill ? selectedId : null, wantsBackfill ? from : null);

  const close = () => {
    setSelectedId(null);
    setIncludeEarlier(false);
    setFrom(defaultBackfillStart(batch.startDate));
    attach.reset();
    onClose();
  };

  const canAttach = selected !== null && (!wantsBackfill || preview.isSuccess);

  const connect = () =>
    selected &&
    attach.mutate(
      { hydrometerId: selected.id, batchId: batch.id, backfillFrom: wantsBackfill ? from : undefined },
      { onSuccess: close },
    );

  // Moving ends the other batch's feed, so it takes a second tap.
  const confirmThenConnect = () => {
    const elsewhere = selected?.currentAttachment;
    if (!selected || !elsewhere) return connect();
    Alert.alert(
      `Move ${selected.name} to ${batch.name}?`,
      `It stops recording to ${elsewhere.batchName}. Readings it already recorded stay there.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Move', style: 'destructive', onPress: connect },
      ],
    );
  };

  return (
    <SheetModal
      visible={visible}
      title={`Connect a hydrometer to ${batch.name}`}
      onClose={close}
      primary={active.length > 0 ? {
        title: 'Connect',
        disabled: !canAttach,
        loading: attach.isPending,
        onPress: confirmThenConnect,
      } : undefined}
    >
      {isPending && <ActivityIndicator color={theme.colors.primary} />}
      {!isPending && active.length === 0 && (
        <AppText style={{ color: theme.colors.text }}>
          {/* Archived devices ignore readings, so they can't be connected until restored. */}
          {hydrometers && hydrometers.length > 0
            ? 'All your hydrometers are archived. Restore one from Hydrometers in the menu to connect it here.'
            : 'You don’t have any hydrometers yet. Set one up from Hydrometers in the menu (or on journal.example.test) and it appears here once it reports.'}
        </AppText>
      )}

      {active.map((h) => {
        const here = h.currentAttachment?.batchId === batch.id;
        const elsewhere = h.currentAttachment && !here ? h.currentAttachment : null;
        const isSelected = h.id === selectedId;
        return (
          <Pressable
            key={h.id}
            disabled={here}
            onPress={() => setSelectedId(h.id)}
            style={[styles.option, { borderColor: isSelected ? theme.colors.primary : theme.colors.divider, opacity: here ? 0.5 : 1 }]}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected, disabled: here }}
          >
            <Icon
              name={isSelected ? 'radio-button-checked' : 'radio-button-unchecked'}
              type="material"
              color={isSelected ? theme.colors.primary : theme.colors.muted}
              style={styles.radio}
            />
            <View style={styles.optionText}>
              <AppText style={{ color: theme.colors.text, fontWeight: '600' }}>{h.name}</AppText>
              <AppText style={[styles.meta, { color: theme.colors.muted }]}>
                {here
                  ? 'Already feeding this batch'
                  : elsewhere
                    ? `Currently feeding ${elsewhere.batchName}; connecting moves it here`
                    : h.lastReadingAt ? `Last reading ${fromNow(h.lastReadingAt)}` : 'No readings yet'}
              </AppText>
            </View>
          </Pressable>
        );
      })}

      {canBackfill && (
        <View style={styles.backfill}>
          <View style={styles.switchRow}>
            <AppText style={[styles.switchLabel, { color: theme.colors.text }]}>Also add readings it sent before now</AppText>
            <PreferenceSwitch accessibilityLabel="Include earlier readings" value={includeEarlier} onValueChange={setIncludeEarlier} />
          </View>
          {wantsBackfill && (
            <DatePicker
              label="Starting from"
              value={from}
              onChange={setFrom}
              minimumDate={dayjs().subtract(BACKFILL_WINDOW_DAYS, 'day').toDate()}
              maximumDate={new Date()}
            />
          )}
          {wantsBackfill && (
            <AppText style={[styles.meta, { color: preview.isError ? theme.colors.error : theme.colors.muted }]}>
              {preview.isFetching
                ? 'Checking…'
                : preview.isError
                  ? preview.error.message
                  : preview.isSuccess
                    ? preview.data.readingCount === 0
                      ? 'No earlier unattached readings in that range.'
                      : `Adds ${preview.data.readingCount} reading${preview.data.readingCount === 1 ? '' : 's'}.`
                    : ''}
            </AppText>
          )}
        </View>
      )}

      {attach.isError && <AppText style={[styles.meta, { color: theme.colors.error, marginTop: 8 }]}>{attach.error.message}</AppText>}
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'flex-start', borderBottomWidth:1, paddingVertical:12 },
  radio: { marginRight: 8, marginTop: 1 },
  optionText: { flex: 1 },
  meta: { fontSize: 13, marginTop: 2 },
  backfill: { marginTop: 8 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  switchLabel: { flex: 1, fontSize: 14 },
});
