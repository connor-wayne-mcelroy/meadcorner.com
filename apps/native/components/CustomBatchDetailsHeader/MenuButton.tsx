import { BatchMenu } from '@/components/CustomBatchDetailsHeader/BatchMenu';
import { MeadBatch } from '@/api/batches';
import { useBatchIngredients } from '@/screens/BatchDetails/Recipe/Ingredients/hooks/useBatchIngredients';
import { confirmDelete } from '@/utils/alerts';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Share } from 'react-native';
import { useDeleteBatch } from './useDeleteBatch';
import { useToggleBatchPublicity } from './useToggleBatchPublicity';
import { createBatchShareMessage } from './utils';

export function MenuButton({ batch }: { batch: MeadBatch }) {
    const theme = useAppTheme();
    const [menuVisible, setMenuVisible] = useState(false);

    const { data: batchIngredients = [] } = useBatchIngredients(batch.id);
    const deleteBatch = useDeleteBatch();
    const togglePublicity = useToggleBatchPublicity();

    const handleDelete = () => {
        confirmDelete('Batch', () => {
            deleteBatch.mutate(batch.id, {
                onSuccess: () => router.replace('/(app)'),
            });
        });
    };

    const handleTogglePublicity = () => {
        togglePublicity.mutate({ id: batch.id, isPublic: !batch?.isPublic });
    };

    const createRichShareMessage = () => {
        if (!batch) return '';
        return createBatchShareMessage(batch, batchIngredients, batch.id);
    };

    const handleShare = async () => {
        try {
            // Ensure we have the batch data before sharing
            if (!batch) {
                Alert.alert('Error', 'Batch data not available. Please try again.');
                return;
            }

            // If batch is private, make it public first, then share
            if (!batch.isPublic) {
                await togglePublicity.mutateAsync({ id: batch.id, isPublic: true });
            }

            const richMessage = createRichShareMessage();
            
            await Share.share({
                message: richMessage,
                title: `Share ${batch.name}`,
            });
        } catch (error) {
            console.error('Error sharing batch:', error);
            Alert.alert('Error', 'Failed to share batch. Please try again.');
        }
    };

    return (
        <>
            <Icon
                name="share"
                type="material"
                color={theme.colors.primary}
                onPress={handleShare}
                style={{ 
                    marginRight: 16,
                    padding: 8,
                    borderRadius: 20,
                    backgroundColor: theme.colors.primary + '10' // Very light primary color background
                }}
                size={24}
            />
            <Icon
                name="more-vert"
                type="material"
                color={theme.colors.text}
                onPress={() => setMenuVisible(true)}
            />
            <BatchMenu
                visible={menuVisible}
                onClose={() => setMenuVisible(false)}
                isPublic={batch?.isPublic ?? false}
                batch={batch!}
                onTogglePublicity={handleTogglePublicity}
                onDelete={handleDelete}
            />
        </>
    );
} 