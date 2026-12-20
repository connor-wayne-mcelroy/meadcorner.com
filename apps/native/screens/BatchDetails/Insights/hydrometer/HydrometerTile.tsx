import type { BatchHydrometerAttachment } from '@/api/hydrometers';
import type { TemperatureUnit } from '@/schemas/temperatureReadings';
import { STATUS_LABELS, formatGravityChange, fromNow, problemMessage } from '@/utils/hydrometers';
import { convertTemp } from '@/utils/temperature';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import React from 'react';
import { StyleSheet, View } from 'react-native';

interface Props {
  attachment: BatchHydrometerAttachment;
  unit: TemperatureUnit;
  // True once the latest reading is already in the Journal.
  logged: boolean;
  onCalibrate: (attachment: BatchHydrometerAttachment) => void;
  onLog: (attachment: BatchHydrometerAttachment) => void;
  onDetach: (attachment: BatchHydrometerAttachment) => void;
}

export function HydrometerTile({ attachment, unit, logged, onCalibrate, onLog, onDetach }: Props) {
  const theme = useAppTheme();
  const { hydrometer, latest, change24h, gravityOffset } = attachment;
  // Only while it feeds this batch: an old attachment's warning isn't this batch's problem.
  const problem = attachment.endedAt ? null : problemMessage(hydrometer);

  return (
    <View style={[styles.tile, { borderColor: theme.colors.divider }]}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <AppText style={[styles.name, { color: theme.colors.text }]} numberOfLines={1}>{hydrometer.name}</AppText>
          <AppText style={[styles.meta, { color: theme.colors.muted }]}>
            {latest ? `Last reading ${fromNow(latest.recordedAt)}` : 'No readings since it was attached'}
          </AppText>
        </View>
        <AppText style={[styles.status, { color: theme.colors.muted }]}>{STATUS_LABELS[hydrometer.status]}</AppText>
      </View>

      {latest && (
        <View style={styles.values}>
          <View>
            <AppText style={[styles.big, { color: theme.colors.text }]}>{latest.specificGravity.toFixed(3)}</AppText>
            <AppText style={[styles.caption, { color: theme.colors.muted }]}>
              Gravity{gravityOffset !== 0 ? ` (calibrated ${gravityOffset > 0 ? '+' : '−'}${Math.abs(gravityOffset).toFixed(3)})` : ''}
            </AppText>
          </View>
          {latest.temperatureC !== null && (
            <View>
              <AppText style={[styles.big, { color: theme.colors.text }]}>
                {convertTemp(latest.temperatureC, 'C', unit).toFixed(1)}°{unit}
              </AppText>
              <AppText style={[styles.caption, { color: theme.colors.muted }]}>Temperature</AppText>
            </View>
          )}
        </View>
      )}

      <View style={styles.footer}>
        {change24h && latest && (
          <AppText style={[styles.meta, { color: theme.colors.muted }]}>{formatGravityChange(change24h, latest.recordedAt)}</AppText>
        )}
        {hydrometer.lastBattery !== null && (
          <AppText style={[styles.meta, { color: theme.colors.muted }]}>🔋 {Math.round(hydrometer.lastBattery)}%</AppText>
        )}
      </View>

      {problem && (
        <View style={[styles.warning, { borderLeftColor: theme.colors.warning, borderLeftWidth: 2 }]}>
          <AppText style={{ color: theme.colors.text }}>{problem}</AppText>
        </View>
      )}

      <View style={styles.actions}>
        <ActionButton title="Calibrate" variant="outline" compact onPress={() => onCalibrate(attachment)} disabled={!latest} buttonStyle={styles.button} />
        <ActionButton title={logged ? 'Logged' : 'Log to Journal'} variant="outline" compact onPress={() => onLog(attachment)} disabled={!latest || logged} buttonStyle={styles.button} />
        <ActionButton title="Detach" variant="clear" compact onPress={() => onDetach(attachment)} titleStyle={{ color: theme.colors.muted }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { paddingVertical:12,borderTopWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  headerText: { flex: 1, minWidth: 0 },
  name: { fontSize: 16, fontWeight: '600' },
  status: { fontSize: 12 },
  meta: { fontSize: 13 },
  values: { flexDirection: 'row', gap: 28, marginTop: 12, flexWrap: 'wrap' },
  big: { fontSize: 28, fontWeight: '700' },
  caption: { fontSize: 12 },
  footer: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  button: { borderRadius: 8 },
  warning: {  padding: 10, marginTop: 10 },
});
