import { Alert } from 'react-native';

/**
 * Shows a confirmation alert for deleting an item.
 * @param itemName - The name of the item being deleted (e.g., "Photo", "Note", "Batch")
 * @param onConfirm - Callback function to execute when user confirms deletion
 */
export function confirmDelete(itemName: string, onConfirm: () => void): void {
  Alert.alert(
    `Delete ${itemName}`,
    `Are you sure you want to delete this ${itemName.toLowerCase()}? This action cannot be undone.`,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: onConfirm },
    ]
  );
}

