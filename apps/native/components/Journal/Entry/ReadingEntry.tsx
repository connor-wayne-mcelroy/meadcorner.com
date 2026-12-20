import { Icons } from '@/components/Icons';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import type { ReadingItem } from '@/components/Journal/types';

interface ReadingEntryProps {
  item: ReadingItem;
  isLast?: boolean;
  onPress: () => void;
}

export function ReadingEntry({ item, isLast = false, onPress }: ReadingEntryProps) {
  const theme = useAppTheme();

  return (
    <TouchableOpacity
      style={[
        styles.container,
        !isLast && [styles.borderBottom, { borderBottomColor: theme.colors.divider }],
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <Icon
          name={Icons.reading}
          type="material"
          color={theme.colors.primary}
          size={20}
          style={styles.icon}
        />
        <View style={styles.details}>
          <AppText style={[styles.gravity, { color: theme.colors.text }]}>
            {Number(item.specificGravity).toFixed(3)} SG
          </AppText>
          {item.notes && (
            <AppText style={[styles.notes, { color: theme.colors.muted }]}>{item.notes}</AppText>
          )}
        </View>
        {item.isFinal && (
          <Icon
            name={Icons.complete}
            type="material"
            color={theme.colors.success}
            size={18}
            style={styles.finalIcon}
          />
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  borderBottom: {
    borderBottomWidth: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  icon: {
    marginRight: 12,
    marginTop: 2,
  },
  details: {
    flex: 1,
  },
  gravity: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 2,
  },
  notes: {
    fontSize: 14,
    lineHeight: 20,
  },
  finalIcon: {
    marginRight: 8,
    marginTop: 2,
  },
});
