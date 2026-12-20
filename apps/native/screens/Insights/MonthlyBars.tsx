import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/Typography';
import { useAppTheme } from '@/theme';
import { recentMonths } from './summary';

type Props = {
  title: string;
  series: { month: string; value: number }[];
  max?: number;
  decimals?: number;
};

export function MonthlyBars({ title, series, max, decimals = 0 }: Props) {
  const { colors } = useAppTheme();
  const rows = recentMonths(series);
  if (!rows.length) return null;
  const scale = max ?? Math.max(1, ...rows.map((row) => row.value));
  return (
    <View style={styles.chart}>
      <AppText style={styles.title}>{title}</AppText>
      {rows.map(({ month, label, value }) => (
        <View key={month} accessible style={styles.row}>
          <AppText style={[styles.month, { color: colors.muted }]}>{label}</AppText>
          <View style={[styles.track, { backgroundColor: colors.divider }]}>
            <View
              style={{
                backgroundColor: colors.primary,
                height: 6,
                width: `${Math.min(100, Math.max(0, (value / scale) * 100))}%`,
              }}
            />
          </View>
          <AppText style={styles.value}>{value.toFixed(decimals)}</AppText>
        </View>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  chart: { paddingVertical: 16, gap: 10 },
  title: { fontSize: 16, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  month: { minWidth: 60, fontSize: 14 },
  track: { flex: 1 },
  value: { minWidth: 34, textAlign: 'right', fontVariant: ['tabular-nums'], fontWeight: '600' },
});
