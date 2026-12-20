import { summarizeChecklist, type ChecklistItem, type ChecklistStatus, type ChecklistSummaryTone } from '@/utils/bottlingChecklist';
import { useAppTheme } from '@/theme';
import { Section } from '@/components/ui/Surfaces';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

const STATUS_ICON: Record<ChecklistStatus, { name: string; label: string }> = {
  ok: { name: 'check-circle-outline', label: 'Looks good' },
  warning: { name: 'alert-outline', label: 'Worth checking' },
  unknown: { name: 'help-circle-outline', label: 'Not enough data' },
};

interface Props {
  items: ChecklistItem[];
  defaultExpanded?: boolean;
}

export function BottlingChecklistCard({ items, defaultExpanded = false }: Props) {
  const theme = useAppTheme();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const summary = summarizeChecklist(items);

  const statusColor: Record<ChecklistStatus, string> = {
    ok: theme.colors.success,
    warning: theme.colors.warning,
    unknown: theme.colors.outline,
  };
  const summaryColor: Record<ChecklistSummaryTone, string> = {
    warning: theme.colors.warning,
    neutral: theme.colors.muted,
    ok: theme.colors.muted,
  };

  return (
    <Section style={{marginHorizontal:16}}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((e) => !e)}
        style={styles.header}
      >
        <Icon name="bottle-wine-outline" type="material-community" size={20} color={theme.colors.primary} style={styles.headerIcon} />
        <View style={styles.headerText}>
          <AppText style={[styles.title, { color: theme.colors.text }]}>Before you bottle</AppText>
          <AppText style={[styles.summary, { color: summaryColor[summary.tone] }]}>{summary.label}</AppText>
        </View>
        <Icon name={expanded ? 'chevron-up' : 'chevron-down'} type="material-community" size={24} color={theme.colors.muted} />
      </Pressable>

      {expanded && (
        <View style={styles.body}>
          <AppText style={[styles.caption, { color: theme.colors.muted }]}>
            Based on the readings and additions in your journal.
          </AppText>
          {items.map((item) => (
            <View key={item.id} style={styles.item}>
              <Icon
                name={STATUS_ICON[item.status].name}
                type="material-community"
                size={20}
                color={statusColor[item.status]}
                accessibilityLabel={STATUS_ICON[item.status].label}
                containerStyle={styles.itemIcon}
              />
              <View style={styles.itemText}>
                <AppText style={[styles.itemTitle, { color: theme.colors.text }]}>{item.title}</AppText>
                <AppText style={[styles.itemDetail, { color: theme.colors.muted }]}>{item.detail}</AppText>
              </View>
            </View>
          ))}
        </View>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  headerIcon: { marginRight: 8 },
  headerText: { flex: 1 },
  title: { fontSize: 18, fontWeight: '700' },
  summary: { fontSize: 13, marginTop: 2 },
  body: { marginTop: 12 },
  caption: { fontSize: 13, marginBottom: 8 },
  item: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 6 },
  itemIcon: { marginRight: 10, marginTop: 1 },
  itemText: { flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: '600' },
  itemDetail: { fontSize: 14, lineHeight: 20, marginTop: 2 },
});
