import { Icons } from '@/components/Icons';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import type { StepFeedItem } from '@/components/Journal/types';

interface StepFeedEntryProps {
  item: StepFeedItem;
  isLast?: boolean;
  onPress: () => void;
}

export function StepFeedEntry({ item, isLast = false, onPress }: StepFeedEntryProps) {
  const theme = useAppTheme();
  const pre = Number(item.preFeedingSg).toFixed(3);
  const post = Number(item.postFeedingSg).toFixed(3);
  const bump = (Number(item.postFeedingSg) - Number(item.preFeedingSg)).toFixed(3);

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
          color={theme.colors.success}
          size={20}
          style={styles.icon}
        />
        <View style={styles.details}>
          <AppText style={[styles.title, { color: theme.colors.text }]}>
            Step Feeding
          </AppText>
          <AppText style={[styles.body, { color: theme.colors.muted }]}>
            {pre} → {post} (+{bump})
          </AppText>
          {item.ingredientsNote ? (
            <AppText style={[styles.body, { color: theme.colors.muted }]}>{item.ingredientsNote}</AppText>
          ) : null}
          {item.notes ? (
            <AppText style={[styles.body, { color: theme.colors.muted }]}>{item.notes}</AppText>
          ) : null}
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
    marginBottom: 2,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
});
