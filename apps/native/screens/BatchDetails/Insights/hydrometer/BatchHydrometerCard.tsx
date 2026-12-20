import type { BatchHydrometerAttachment } from '@/api/hydrometers';
import {
  batchReadingsKey,
  useBatchHydrometerReadings,
  useDetachHydrometer,
  useHydrometers,
  useUid,
} from '@/hooks/hydrometers/useHydrometers';
import type { TemperatureUnit } from '@/schemas/temperatureReadings';
import { useQueryClient } from '@tanstack/react-query';
import { useAppTheme } from '@/theme';
import { Section } from '@/components/ui/Surfaces';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { SegmentedControl, ActionButton } from '@/components/ui/Actions';
import dayjs from 'dayjs';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, StyleSheet, View } from 'react-native';
import { CalibrateModal } from './CalibrateModal';
import { ConnectHydrometerModal } from './ConnectHydrometerModal';
import { DeviceChart } from './DeviceChart';
import type { ManualTemperature } from './chartData';
import { HydrometerTile } from './HydrometerTile';
import { journalEntriesFor, useLogToJournal } from './useLogToJournal';

const UNITS: TemperatureUnit[] = ['F', 'C'];

interface Props {
  batch: { id: number; name: string; startDate: string };
  // measuredAt is the Journal reading's own time when a step feed absorbed it.
  manualReadings: { date: string; specificGravity: number; measuredAt?: string }[];
  manualTemperatures?: ManualTemperature[];
}

// Rendered independently of the manual-stats "Not Enough Data" state so a
// batch measured only by a hydrometer still shows its device data.
export function BatchHydrometerCard({ batch, manualReadings, manualTemperatures = [] }: Props) {
  const theme = useAppTheme();
  const queryClient = useQueryClient();
  const uid = useUid();
  const { data, isPending, error } = useBatchHydrometerReadings(batch.id);
  const { data: hydrometers } = useHydrometers({ poll: false });
  const detach = useDetachHydrometer();
  const logToJournal = useLogToJournal(batch.id);
  const [unitIndex, setUnitIndex] = useState(0);
  const [connectOpen, setConnectOpen] = useState(false);
  const [calibrating, setCalibrating] = useState<BatchHydrometerAttachment | null>(null);

  // React Query's refetch-on-focus isn't wired to screen focus on native.
  useFocusEffect(useCallback(() => {
    queryClient.invalidateQueries({ queryKey: batchReadingsKey(uid, batch.id) });
  }, [queryClient, uid, batch.id]));

  const attachments = data?.attachments ?? [];
  const open = attachments.filter((a) => a.endedAt === null);
  const unit = UNITS[unitIndex];

  // Only for users with a hydrometer, or batches with device data, so batches
  // without one aren't cluttered with a connect prompt.
  const hasHydrometers = (hydrometers?.length ?? 0) > 0;
  if (!hasHydrometers && attachments.length === 0) return null;

  const confirmDetach = (attachment: BatchHydrometerAttachment) => {
    Alert.alert(
      `Detach ${attachment.hydrometer.name}?`,
      'It stops recording to this batch. Readings it already recorded stay on the batch.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Detach',
          style: 'destructive',
          onPress: () =>
            detach.mutate(
              { hydrometerId: attachment.hydrometer.id, attachmentId: attachment.id },
              { onError: (err) => Alert.alert('Couldn’t detach', err.message) },
            ),
        },
      ],
    );
  };

  const confirmLog = (attachment: BatchHydrometerAttachment) => {
    const entries = journalEntriesFor(attachment, unit);
    if (!entries) return;
    const { gravity, temperature } = entries;
    const values = temperature
      ? `${gravity.specificGravity.toFixed(3)} and ${temperature.temperature.toFixed(1)}°${temperature.unit}`
      : gravity.specificGravity.toFixed(3);
    Alert.alert(
      'Log to Journal?',
      `Adds ${values} from ${dayjs(gravity.date).format('MMM D, h:mm A')} to this batch’s Journal. Journal readings count toward batch stats.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log',
          onPress: () => logToJournal.mutate(entries, { onError: (err) => Alert.alert('Couldn’t log the reading', err.message) }),
        },
      ],
    );
  };

  // The Journal already has a gravity reading at the device reading's time.
  const isLogged = (attachment: BatchHydrometerAttachment) => {
    const at = attachment.latest && new Date(attachment.latest.recordedAt).getTime();
    return !!at && manualReadings.some((r) => new Date(r.measuredAt ?? r.date).getTime() === at);
  };

  const chartWidth = Dimensions.get('window').width - 32;

  return (
    <Section>
      <View style={styles.header}>
        <Icon name="sensors" type="material" size={20} color={theme.colors.primary} style={styles.headerIcon} />
        <AppText style={[styles.title, { color: theme.colors.text }]}>Hydrometer</AppText>
        {attachments.length > 0 && (
          <SegmentedControl
            buttons={['°F', '°C']}
            selectedIndex={unitIndex}
            onPress={setUnitIndex}
            style={styles.unitToggle}
          />
        )}
      </View>

      {isPending && <ActivityIndicator color={theme.colors.primary} />}
      {error && <AppText style={{ color: theme.colors.error }}>Couldn’t load hydrometer readings.</AppText>}

      {data && attachments.length === 0 && (
        <AppText style={[styles.body, { color: theme.colors.muted }]}>
          Connect a RAPT Pill, Tilt, iSpindel or other hydrometer and Batch Journal records this batch’s gravity and temperature automatically.
        </AppText>
      )}

      {open.map((attachment) => (
        <HydrometerTile
          key={attachment.id}
          attachment={attachment}
          unit={unit}
          logged={logToJournal.isPending || isLogged(attachment)}
          onCalibrate={setCalibrating}
          onLog={confirmLog}
          onDetach={confirmDetach}
        />
      ))}

      {attachments.length > 0 && (
        <DeviceChart attachments={attachments} manualReadings={manualReadings} manualTemperatures={manualTemperatures} unit={unit} width={chartWidth} bucketSeconds={data?.bucketSeconds ?? null} />
      )}

      <ActionButton
        title="Connect a hydrometer"
        variant={open.length === 0 ? 'solid' : 'outline'}
        onPress={() => setConnectOpen(true)}
        buttonStyle={styles.connect}
        containerStyle={styles.connectContainer}
      />

      <ConnectHydrometerModal visible={connectOpen} onClose={() => setConnectOpen(false)} batch={batch} />
      <CalibrateModal attachment={calibrating} onClose={() => setCalibrating(null)} />
    </Section>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  headerIcon: { marginRight: 8 },
  title: { fontSize: 18, fontWeight: '700', flex: 1 },
  unitToggle: { width: 100, height: 30, marginVertical: 0, marginHorizontal: 0 },
  body: { fontSize: 14, lineHeight: 20, marginBottom: 8 },
  connect: { borderRadius: 8 },
  connectContainer: { marginTop: 12 },
});
