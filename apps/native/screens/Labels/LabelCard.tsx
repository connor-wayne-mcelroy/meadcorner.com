import type { MeadBatch } from '@/api/batches';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { Icon } from '@/components/ui/Icon';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Image as ExpoImage } from 'expo-image';

interface LabelCardProps {
  batch: MeadBatch;
  count: number;
  onCountChange: (value: number) => void;
  onEdit: () => void;
  onOpen: () => void;
  maxPerBatch: number;
  showAddButton?: boolean;
  onAdd?: () => void;
}

export function LabelCard({
  batch,
  count,
  onCountChange,
  onEdit,
  onOpen,
  maxPerBatch,
  showAddButton = false,
  onAdd,
}: LabelCardProps) {
  const theme = useAppTheme();
  const hasLabel = Boolean(batch.labelUrl);

  if (showAddButton && !hasLabel) {
    return (
      <View
        style={[
          styles.row,
          styles.emptyCard,
          {
            borderColor: theme.colors.divider,
          },
        ]}
      >
        <AppText
          style={[styles.batchNameEmpty, { color: theme.colors.text }]}
          numberOfLines={2}
          ellipsizeMode="tail"
        >
          {batch.name}
        </AppText>
        <TouchableOpacity
          onPress={onAdd}
          style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
        >
          <Icon name="add-link" type="material" size={20} color={theme.colors.surface} />
          <AppText style={[styles.addButtonText, { color: theme.colors.onPrimary }]}>
            Add Label
          </AppText>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.row, { borderColor: theme.colors.divider }]}>
      {/* Image Container - 1:1 aspect ratio */}
      <TouchableOpacity
        style={styles.imageContainer}
        accessibilityLabel="Open label"
        onPress={hasLabel ? onOpen : undefined}
        activeOpacity={hasLabel ? 0.8 : 1}
      >
        {hasLabel ? (
          <ExpoImage
            source={{ uri: batch.labelUrl! }}
            style={styles.image}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <View style={[styles.placeholder, { backgroundColor: theme.colors.faint }]}>
            <Icon name="image" type="material" size={32} color={theme.colors.muted} />
            <AppText style={[styles.placeholderText, { color: theme.colors.muted }]}>
              No label
            </AppText>
          </View>
        )}

        {/* Action buttons overlay */}
        {hasLabel && (
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: 'rgba(0,0,0,0.6)' }]}
              onPress={(e) => {
                e.stopPropagation();
                onOpen();
              }}
            >
              <Icon name="open-in-new" type="material" size={16} color="white" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: 'rgba(0,0,0,0.6)' }]}
              onPress={(e) => {
                e.stopPropagation();
                onEdit();
              }}
            >
              <Icon name="edit" type="material" size={16} color="white" />
            </TouchableOpacity>
          </View>
        )}
      </TouchableOpacity>

      {/* Content */}
      <View style={styles.content}>
        <AppText
          style={[styles.batchName, { color: theme.colors.text }]}
          numberOfLines={2}
          ellipsizeMode="tail"
        >
          {batch.name}
        </AppText>

        {/* Quantity Controls */}
        <View style={styles.quantityControls}>
          {count > 0 ? (
            <TouchableOpacity
              style={[
                styles.quantityButton,
                {
                  borderColor: theme.colors.divider,
                  backgroundColor: theme.colors.surface,
                },
              ]}
              accessibilityLabel="Remove one label"
              onPress={() => onCountChange(count - 1)}
            >
              <Icon name="remove" type="material" size={20} color={theme.colors.text} />
            </TouchableOpacity>
          ) : (
            <View style={[styles.quantityButton, { borderColor: 'transparent' }]} />
          )}

          <View style={[styles.quantityInput, { borderColor: theme.colors.divider }]}>
            <AppText style={[styles.quantityText, { color: theme.colors.text }]}>{count}</AppText>
          </View>

          <TouchableOpacity
            style={[
              styles.quantityButton,
              {
                borderColor: theme.colors.divider,
                backgroundColor: count >= maxPerBatch ? theme.colors.faint : theme.colors.surface,
              },
            ]}
            accessibilityLabel="Add one label"
            onPress={() => onCountChange(count + 1)}
            disabled={count >= maxPerBatch}
          >
            <Icon
              name="add"
              type="material"
              size={20}
              color={count >= maxPerBatch ? theme.colors.muted : theme.colors.text}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  emptyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 64,
  },
  imageContainer: {
    width: 92,
    borderRadius: 10,
    aspectRatio: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    marginTop: 8,
    fontSize: 14,
  },
  actions: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    flexDirection: 'row',
    gap: 4,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  batchName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  batchNameEmpty: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 16,
    textAlignVertical: 'center',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 6,
  },
  quantityButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityInput: {
    minWidth: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  quantityText: {
    fontSize: 16,
    fontWeight: '600',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
