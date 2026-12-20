import { Icons } from '@/components/Icons';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import type { NoteItem } from '@/components/Journal/types';

interface NoteEntryProps {
  item: NoteItem;
  isLast?: boolean;
  onPress: () => void;
}

export function NoteEntry({ item, isLast = false, onPress }: NoteEntryProps) {
  const theme = useAppTheme();

  return (
    <TouchableOpacity
      style={[
        styles.container, 
        !isLast && [styles.borderBottom, { borderBottomColor: theme.colors.divider }]
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <Icon
          name={Icons.note}
          type="material"
          color={theme.colors.primary}
          size={20}
          style={styles.icon}
        />
        <View style={styles.details}>
          {item.title && (
            <AppText style={[styles.title, { color: theme.colors.text }]}>{item.title}</AppText>
          )}
          <AppText style={[styles.contentText, { color: theme.colors.text }]}>{item.content}</AppText>
        </View>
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
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  contentText: {
    fontSize: 16,
    lineHeight: 22,
  },
});

