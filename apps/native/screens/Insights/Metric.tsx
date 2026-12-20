import { AppText } from '@/components/ui/Typography';
import { useAppTheme } from '@/theme';
import { View, StyleSheet } from 'react-native';

export function Metric({
  value,
  label,
  subtitle,
}: {
  value: string;
  label: string;
  subtitle?: string;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.metric, { borderColor: colors.divider }]}>
      <AppText
        variant="metric"
        adjustsFontSizeToFit
        numberOfLines={1}
        minimumFontScale={0.72}
        style={{ fontSize: 24 }}
      >
        {value}
      </AppText>
      <AppText variant="caption">{label}</AppText>
      {!!subtitle && <AppText style={{ fontSize: 12, color: colors.muted }}>{subtitle}</AppText>}
    </View>
  );
}
const styles = StyleSheet.create({
  metric: { flex: 1, minHeight: 76, borderBottomWidth: 1, paddingVertical: 12, gap: 4 },
});
