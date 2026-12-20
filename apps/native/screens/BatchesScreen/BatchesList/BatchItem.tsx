import type { MeadBatch } from '@/api/batches';
import { Icons } from '@/components/Icons';
import { Icon } from '@/components/ui/Icon';
import { useUnits } from '@/screens/BatchDetails/hooks/useUnits';
import { useAppTheme } from '@/theme';
import { describeFermentationStatus } from '@/utils/fermentationStatus';
import { formatVolumeDisplay } from '@/utils/volumeUtils';
import { daysBetween } from '@/utils/date';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export function BatchItem({ batch, isLast = false }: { batch: MeadBatch; isLast?: boolean }) {
  const { colors } = useAppTheme();
  const { data: units = [] } = useUnits();
  const [failedPhoto, setFailedPhoto] = useState<string>();
  const age = daysBetween(batch.startDate);
  const volume = formatVolumeDisplay(
    batch.gallons,
    units.find((unit) => unit.id === batch.preferredVolumeUnitId)
  );
  const status = describeFermentationStatus(batch.fermentationStatus, batch.fermentationCompleted);
  const label = status?.label ?? 'Fermenting';
  const state =
    batch.fermentationStatus?.state ?? (batch.fermentationCompleted ? 'complete' : 'fermenting');
  const statusColors: Record<string, string> = {
    complete: colors.success,
    stable: colors.secondary,
    stalled: colors.error,
    fermenting: colors.warning,
    slowing: colors.secondary,
  };
  const color = statusColors[state] ?? colors.muted;
  const photo = batch.latestPhoto;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/(app)/(batches)/[id]', params: { id: batch.id } })}
      style={({ pressed }) => [
        styles.item,
        !isLast && { borderBottomWidth: 1, borderColor: colors.divider },
        pressed && { backgroundColor: colors.subtle },
      ]}
    >
      <View style={styles.top}>
        <View style={styles.copy}>
          <View style={styles.nameRow}>
            {!!batch.color && batch.color.toUpperCase() !== '#FFFFFF' && (
              <View
                style={[
                  styles.dot,
                  { backgroundColor: batch.color, borderColor: colors.muted + '55' },
                ]}
              />
            )}
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
              {batch.name}
            </Text>
            {batch.isPublic && (
              <Icon
                accessibilityLabel="Public"
                name={Icons.public}
                type="material-community"
                color={colors.muted}
                size={16}
              />
            )}
          </View>
          {!!batch.description && (
            <Text style={[styles.description, { color: colors.muted }]} numberOfLines={2}>
              {batch.description}
            </Text>
          )}
        </View>
        {!!photo && photo !== failedPhoto && (
          <Image
            accessible
            accessibilityRole="image"
            accessibilityLabel={batch.name + ' photo'}
            source={{ uri: photo }}
            recyclingKey={photo}
            onError={() => setFailedPhoto(photo)}
            style={styles.photo}
            contentFit="cover"
          />
        )}
      </View>
      <View style={styles.metadata}>
        <View style={styles.status}>
          <View style={[styles.badge, { backgroundColor: color + '19' }]}>
            <Icon name={status?.icon ?? 'bubble-chart'} size={15} color={color} />
            <Text style={[styles.label, { color }]}>{label}</Text>
          </View>
          {!!status?.detail && (
            <Text style={{ fontSize: 13, color: colors.muted }}>{status.detail}</Text>
          )}
        </View>
        <Text style={[styles.measure, { color: colors.muted }]}>
          {age} {age === 1 ? 'day' : 'days'} · {volume}
        </Text>
      </View>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  item: { paddingVertical: 17, gap: 12, marginHorizontal: 20 },
  top: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  copy: { flex: 1, gap: 6 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  name: { fontSize: 20, fontWeight: '700', letterSpacing: -0.55, flexShrink: 1 },
  description: { fontSize: 14, lineHeight: 19 },
  dot: { width: 11, height: 11, borderWidth: 1, borderRadius: 3 },
  photo: { width: 72, height: 65, borderRadius: 10 },
  metadata: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 7,
  },
  status: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    gap: 5,
    borderRadius: 20,
  },
  label: { fontSize: 13, fontWeight: '600' },
  measure: { fontSize: 14, fontVariant: ['tabular-nums'] },
});
