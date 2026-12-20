import { usePublicBatch } from '@/hooks/usePublicBatch';
import { usePublicBatchId } from '../../hooks/usePublicBatchId';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { StyleSheet, View } from 'react-native';

export function PublicRecipeInstructionsSection() {
    const theme = useAppTheme();
    const publicBatchId = usePublicBatchId();
    const { data: publicBatch } = usePublicBatch(publicBatchId);

    const instructions = publicBatch?.batch.recipeInstructions;

    return (
        <View style={styles.container}>
            <View style={[styles.sectionHeader, { borderBottomColor: theme.colors.divider }]}>
                <AppText style={[styles.sectionTitle, { color: theme.colors.text }]}>Instructions</AppText>
            </View>

            <View style={styles.contentContainer}>
                <AppText style={[styles.displayText, { color: instructions ? theme.colors.text : theme.colors.muted }]}>
                    {instructions || 'No instructions provided for this recipe.'}
                </AppText>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: 'transparent',
        marginBottom: 20,
    },
    sectionHeader: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
    },
    contentContainer: {
        paddingHorizontal: 16,
        paddingVertical: 16,
        minHeight: 60,
        justifyContent: 'center',
    },
    displayText: {
        fontSize: 16,
        lineHeight: 24,
        fontStyle: 'italic',
    },
});

