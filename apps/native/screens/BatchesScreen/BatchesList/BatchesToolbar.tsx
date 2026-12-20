import { SearchField } from '@/components/ui/Fields';
import Feather from '@expo/vector-icons/Feather';
import { useAppTheme } from '@/theme';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const sorts = { date: 'Newest', name: 'Name', volume: 'Volume' } as const;
export type SortOption = keyof typeof sorts;
interface Props {
  query: string;
  sort: SortOption;
  onSearchChange: (value: string) => void;
  onSortChange: (key: SortOption) => void;
}
export function BatchesToolbar({ query, sort, onSearchChange, onSortChange }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.toolbar}>
      <SearchField
        placeholder="Search batches"
        value={query}
        onChangeText={onSearchChange}
        frameStyle={{ borderColor: colors.divider }}
      />
      <View style={[styles.options, { borderColor: colors.divider }]}>
        {(Object.keys(sorts) as SortOption[]).map((key) => {
          const selected = sort === key;
          return (
            <Pressable
              key={key}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={'Sort by ' + sorts[key]}
              onPress={() => onSortChange(key)}
              style={[
                styles.option,
                { borderBottomColor: selected ? colors.primary : 'transparent' },
              ]}
            >
              {selected && (
                <Feather
                  name={key === 'name' ? 'arrow-up' : 'arrow-down'}
                  size={15}
                  color={colors.primary}
                />
              )}
              <Text
                style={{
                  color: selected ? colors.primary : colors.muted,
                  fontSize: 15,
                  fontWeight: selected ? '700' : '500',
                }}
              >
                {sorts[key]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  toolbar: { marginHorizontal: 20, gap: 6 },
  options: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 26, borderBottomWidth: 1 },
  option: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    minHeight: 48,
    borderBottomWidth: 2,
  },
});
