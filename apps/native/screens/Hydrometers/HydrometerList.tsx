import type { Hydrometer } from '@/api/hydrometers';
import { SheetModal } from '@/components/SheetModal';
import {
  useArchiveHydrometer,
  useHydrometers,
  useRenameHydrometer,
  useRestoreHydrometer,
} from '@/hooks/hydrometers/useHydrometers';
import { BRAND_LABELS, STATUS_LABELS, fromNow, problemMessage } from '@/utils/hydrometers';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { Icon } from '@/components/ui/Icon';
import { Section } from '@/components/ui/Surfaces';
import { FormField } from '@/components/ui/Fields';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

const NAME_MAX = 50;

function StatusBadge({ hydrometer }: { hydrometer: Hydrometer }) {
  const theme = useAppTheme();
  const archived = hydrometer.archivedAt !== null;
  const color = archived
    ? theme.colors.faint
    : hydrometer.status === 'reporting'
      ? theme.colors.success
      : hydrometer.status === 'offline'
        ? theme.colors.warning
        : theme.colors.faint;
  return (
    <View style={[styles.badge, { backgroundColor: color + '22', borderColor: color }]}>
      <AppText style={[styles.badgeText, { color: theme.colors.text }]}>
        {archived ? 'Archived' : STATUS_LABELS[hydrometer.status]}
      </AppText>
    </View>
  );
}

export function HydrometerRow({ hydrometer, onActions }: { hydrometer: Hydrometer; onActions: (h: Hydrometer) => void }) {
  const theme = useAppTheme();
  const archived = hydrometer.archivedAt !== null;
  const problem = archived ? null : problemMessage(hydrometer);

  return (
    <View style={[styles.row, { borderColor: theme.colors.divider, opacity: archived ? 0.7 : 1 }]}>
      <View style={styles.rowHeader}>
        <View style={styles.rowTitle}>
          <AppText style={[styles.name, { color: theme.colors.text }]} numberOfLines={1}>{hydrometer.name}</AppText>
          <AppText style={[styles.meta, { color: theme.colors.muted }]}>{BRAND_LABELS[hydrometer.brand]}</AppText>
        </View>
        <StatusBadge hydrometer={hydrometer} />
        <Pressable onPress={() => onActions(hydrometer)} hitSlop={10} accessibilityLabel={`Actions for ${hydrometer.name}`} style={styles.more}>
          <Icon name="more-vert" type="material" color={theme.colors.muted} />
        </Pressable>
      </View>

      <View style={styles.details}>
        <AppText style={[styles.meta, { color: theme.colors.muted }]}>
          {hydrometer.lastReadingAt ? `Last reading ${fromNow(hydrometer.lastReadingAt)}` : 'No readings yet'}
        </AppText>
        {hydrometer.lastBattery !== null && (
          <AppText style={[styles.meta, { color: theme.colors.muted }]}>🔋 {Math.round(hydrometer.lastBattery)}%</AppText>
        )}
      </View>

      {hydrometer.currentAttachment && (
        <AppText style={[styles.meta, { color: theme.colors.text, marginTop: 4 }]}>
          Feeding{' '}
          <AppText
            style={{ color: theme.colors.primary }}
            onPress={() => router.push({ pathname: '/(app)/(batches)/[id]', params: { id: hydrometer.currentAttachment!.batchId } })}
          >
            {hydrometer.currentAttachment.batchName}
          </AppText>
        </AppText>
      )}

      {problem && (
        <View style={[styles.warning, { borderLeftColor: theme.colors.warning, borderLeftWidth: 2 }]}>
          <AppText style={{ color: theme.colors.text }}>{problem}</AppText>
        </View>
      )}
    </View>
  );
}

export function HydrometerList() {
  const theme = useAppTheme();
  const { data: hydrometers, isPending, error } = useHydrometers();
  const rename = useRenameHydrometer();
  const archive = useArchiveHydrometer();
  const restore = useRestoreHydrometer();
  const [renaming, setRenaming] = useState<Hydrometer | null>(null);
  const [name, setName] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const active = hydrometers?.filter((h) => !h.archivedAt) ?? [];
  const archived = hydrometers?.filter((h) => h.archivedAt) ?? [];
  const showError = (title: string) => (err: Error) => Alert.alert(title, err.message);

  const openActions = (hydrometer: Hydrometer) => {
    const isArchived = hydrometer.archivedAt !== null;
    Alert.alert(hydrometer.name, undefined, [
      { text: 'Rename', onPress: () => { setName(hydrometer.name); setRenaming(hydrometer); } },
      isArchived
        ? { text: 'Restore', onPress: () => restore.mutate(hydrometer.id, { onError: showError('Couldn’t restore') }) }
        : {
            text: 'Archive',
            style: 'destructive',
            onPress: () =>
              Alert.alert(
                `Archive ${hydrometer.name}?`,
                'It stops feeding any batch, and new readings from it are ignored. Its history stays, and you can restore it any time.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Archive', style: 'destructive', onPress: () => archive.mutate(hydrometer.id, { onError: showError('Couldn’t archive') }) },
                ],
              ),
          },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const trimmed = name.trim();

  return (
    <Section>
      <View style={styles.header}>
        <Icon name="sensors" type="material" size={20} color={theme.colors.primary} style={styles.headerIcon} />
        <AppText style={[styles.title, { color: theme.colors.text }]}>Your hydrometers</AppText>
      </View>

      {isPending && <ActivityIndicator color={theme.colors.primary} />}
      {error && <AppText style={{ color: theme.colors.error }}>Couldn’t load your hydrometers. Pull down to retry.</AppText>}

      {hydrometers && hydrometers.length === 0 && (
        <View style={styles.empty}>
          <ActivityIndicator size="small" color={theme.colors.muted} />
          <AppText style={[styles.emptyText, { color: theme.colors.muted }]}>
            Waiting for your first reading. Your hydrometer appears here as soon as it sends one.
          </AppText>
        </View>
      )}

      {hydrometers && hydrometers.length > 0 && active.length === 0 && (
        <AppText style={[styles.emptyText, { color: theme.colors.muted, marginBottom: 8 }]}>
          All your hydrometers are archived. Restore one below, or a new device appears here when it first reports.
        </AppText>
      )}

      {active.map((h) => <HydrometerRow key={h.id} hydrometer={h} onActions={openActions} />)}

      {archived.length > 0 && (
        <>
          <Pressable onPress={() => setShowArchived((open) => !open)} style={styles.archivedToggle}>
            <AppText style={{ color: theme.colors.primary }}>{showArchived ? 'Hide' : 'Show'} archived ({archived.length})</AppText>
          </Pressable>
          {showArchived && archived.map((h) => <HydrometerRow key={h.id} hydrometer={h} onActions={openActions} />)}
        </>
      )}

      <SheetModal
        visible={renaming !== null}
        title="Rename hydrometer"
        onClose={() => setRenaming(null)}
        primary={{
          title: 'Save',
          disabled: !trimmed,
          loading: rename.isPending,
          onPress: () =>
            renaming &&
            rename.mutate(
              { id: renaming.id, name: trimmed },
              { onSuccess: () => setRenaming(null), onError: showError('Couldn’t rename') },
            ),
        }}
      >
        <FormField
          value={name}
          onChangeText={setName}
          maxLength={NAME_MAX}
          autoFocus
          label="Name"
        />
        <AppText style={[styles.meta, { color: theme.colors.muted, textAlign: 'right' }]}>{name.length}/{NAME_MAX}</AppText>
      </SheetModal>
    </Section>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  headerIcon: { marginRight: 8 },
  title: { fontSize: 20, fontWeight: '700', flex: 1 },
  empty: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  emptyText: { flex: 1, fontSize: 14, lineHeight: 20 },
  row: { paddingVertical:12,borderBottomWidth:1 },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowTitle: { flex: 1, minWidth: 0 },
  name: { fontSize: 16, fontWeight: '600' },
  meta: { fontSize: 13 },
  details: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6 },
  badge: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 12 },
  more: { padding: 2 },
  warning: {  padding: 10, marginTop: 8 },
  archivedToggle: { paddingVertical: 8 },
});
