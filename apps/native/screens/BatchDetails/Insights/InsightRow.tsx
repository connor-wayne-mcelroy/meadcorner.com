import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { StyleSheet, View } from 'react-native';

interface InsightRowProps {
  label: string;
  value: string | number | null;
  icon: string;
  unit?: string;
}

export function InsightRow({ label, value, icon, unit = '' }: InsightRowProps) {
  const theme = useAppTheme();

  return (
    <View style={[styles.insightRow, { borderBottomColor: theme.colors.divider }]}>
      <Icon name={icon} type="material-community" size={19} color={theme.colors.primary} />
      <AppText style={[styles.insightLabel, { color: theme.colors.muted }]}>{label}</AppText>
      <AppText style={[styles.insightValue, { color: theme.colors.text }]}>
        {value ?? 'N/A'}
        {value != null ? unit : ''}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  insightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  insightLabel: {
    flex: 1,
    marginLeft: 9,
    fontSize: 16,
  },
  // A long value (a status with its reading age) wraps rather than pushing
  // the label out of the row.
  insightValue: {
    flexShrink: 1,
    maxWidth: '60%',
    marginLeft: 8,
    textAlign: 'right',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
