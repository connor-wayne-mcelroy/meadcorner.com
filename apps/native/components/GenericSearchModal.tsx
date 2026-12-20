import { useAppTheme } from '@/theme';
import React, { useState } from 'react';
import { FlatList, Modal } from 'react-native';
import { SearchForm } from './SearchForm';

interface GenericSearchModalProps<T> {
  visible: boolean;
  onClose: () => void;
  searchPlaceholder: string;
  data: T[];
  keyExtractor: (item: T) => string | number;
  renderItem: (item: T) => React.ReactNode;
  filterItem?: (item: T, query: string) => boolean;
  headerContent?: React.ReactNode;
  actionButton?: {
    title: string;
    onPress: () => void;
    disabled?: boolean;
    loading?: boolean;
  };
  // Rendered inside this modal so a further modal (e.g. a "create" form) is
  // presented on top of it. iOS silently refuses to present a sibling modal
  // while this one is showing.
  children?: React.ReactNode;
}

export function GenericSearchModal<T>({
  visible,
  onClose,
  searchPlaceholder,
  data,
  keyExtractor,
  renderItem,
  filterItem,
  headerContent,
  actionButton,
  children,
}: GenericSearchModalProps<T>) {
  const [searchQuery, setSearchQuery] = useState('');
  const theme = useAppTheme();
  const filteredData = filterItem
    ? data.filter((item) => filterItem(item, searchQuery))
    : data;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <SearchForm
        onClose={onClose}
        actionButton={actionButton}
        searchPlaceholder={searchPlaceholder}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        headerContent={headerContent}
      >
        <FlatList
          data={filteredData}
          keyExtractor={(item) => String(keyExtractor(item))}
          renderItem={({ item }) => renderItem(item) as React.ReactElement}
          keyboardShouldPersistTaps="handled"
          style={{ borderTopWidth: 1, borderTopColor: theme.colors.divider }}
        />
      </SearchForm>
      {children}
    </Modal>
  );
}
