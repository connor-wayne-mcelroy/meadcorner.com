import type { TagWithBatch } from '@/schemas/tags';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import { SearchField } from '@/components/ui/Fields';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';
import { TagCard } from './TagCard';
import { useCreateTag } from './useCreateTag';
import { useDownloadPDF } from './useDownloadPDF';
import { useTags } from './useTags';

export function TagsScreen() {
  const theme = useAppTheme();
  const { data: tags, error, isLoading, refetch } = useTags({});
  const [selectedPart, setSelectedPart] = useState(1);
  const pdfParts = Math.ceil((tags?.length ?? 0) / 200);
  const pdfPart = Math.min(selectedPart, pdfParts);
  const [searchTerm, setSearchTerm] = useState('');
  const { handleDownloadPDF } = useDownloadPDF(pdfParts > 1 ? pdfPart : undefined);
  const createTagMutation = useCreateTag();

  // Filter and sort tags - assigned first, then by creation date
  const filteredTags = tags?.filter((tag: TagWithBatch) => {
    if (!searchTerm.trim()) return true;
    const search = searchTerm.toLowerCase();
    return (
      tag.token.toLowerCase().includes(search) ||
      tag.batch?.name.toLowerCase().includes(search) ||
      tag.recipientName?.toLowerCase().includes(search)
    );
  }).sort((a, b) => {
    // Sort assigned tags first
    if (a.assignedBatchId && !b.assignedBatchId) return -1;
    if (!a.assignedBatchId && b.assignedBatchId) return 1;

    // Then sort by creation date (newest first)
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  }) || [];


  if (error) {
    Alert.alert('Error', error instanceof Error ? error.message : 'An error occurred');
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <AppText>An error occurred. Please try again.</AppText>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <AppText style={[styles.loadingText, { color: theme.colors.muted }]}>Loading your tags...</AppText>
      </View>
    );
  }


  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        {pdfParts > 1 && (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
            <ActionButton variant="clear" title="Previous" disabled={pdfPart <= 1} onPress={() => setSelectedPart(pdfPart - 1)} />
            <AppText>PDF {pdfPart} of {pdfParts}</AppText>
            <ActionButton variant="clear" title="Next" disabled={pdfPart >= pdfParts} onPress={() => setSelectedPart(pdfPart + 1)} />
          </View>
        )}
        <View style={styles.header}>
          <View style={styles.headerActions}>
            <ActionButton
              title="Download Tags"
              variant="clear"
              icon={{
                name: 'file-download',
                type: 'material',
                size: 20,
                color: theme.colors.primary
              }}
              titleStyle={[styles.headerButtonText, { color: theme.colors.primary }]}
              onPress={handleDownloadPDF}
            />
            <ActionButton
              title={createTagMutation.isPending ? "Creating..." : "Create Tag"}
              variant="clear"
              icon={createTagMutation.isPending ? undefined : {
                name: 'add',
                type: 'material',
                size: 20,
                color: theme.colors.surface
              }}
              buttonStyle={[styles.getMoreButton, { backgroundColor: theme.colors.primary }]}
              titleStyle={[styles.getMoreButtonText, { color: theme.colors.surface }]}
              onPress={() => createTagMutation.mutate()}
              disabled={createTagMutation.isPending}
              loading={createTagMutation.isPending}
            />
          </View>
        </View>

        {/* Search Bar */}
        <SearchField
          placeholder="Search by code, batch, or recipient..."
          value={searchTerm}
          onChangeText={setSearchTerm}
          containerStyle={styles.searchContainer}
          frameStyle={[styles.searchInputContainer, { backgroundColor: theme.colors.surface }]}
        />

        {/* Tags Grid */}
        <View style={styles.tagsGrid}>
          {filteredTags.map((tag: TagWithBatch) => (
            <TagCard
              key={tag.id}
              tag={tag}
              onRefetch={refetch}
            />
          ))}
        </View>

        {filteredTags.length === 0 && searchTerm && (
          <View style={styles.noResults}>
            <AppText style={styles.noResultsText}>
              No tags found matching &quot;{searchTerm}&quot;
            </AppText>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerButtonText: {
    fontSize: 15,
    fontWeight: '500',
  },
  getMoreButton: {
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  getMoreButtonText: {
    fontSize: 15,
    fontWeight: '500',
  },
  searchContainer: {
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    borderBottomWidth: 0,
    paddingHorizontal: 0,
  },
  searchInputContainer: {
  },
  searchInput: {
    fontSize: 16,
  },
  tagsGrid: {
    flexDirection: 'column',
    alignItems: 'center',
  },
  noResults: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noResultsText: {
    color: '#666',
    fontSize: 16,
  },
}); 