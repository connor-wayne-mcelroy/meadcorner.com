import { PublicJournalTimeline } from '@/screens/PublicBatchDetails/Journal/PublicJournalTimeline';
import { useAppTheme } from '@/theme';
import React from "react";
import {
    ScrollView,
    StyleSheet,
    View,
    ActivityIndicator,
    Text,
} from "react-native";
import { usePublicBatch } from '@/hooks/usePublicBatch';
import { usePublicBatchId } from '../hooks/usePublicBatchId';

export function PublicBatchJournal() {
    const publicBatchId = usePublicBatchId();
    const { data: publicBatch, isLoading, error } = usePublicBatch(publicBatchId);
    const theme = useAppTheme();

    if (isLoading) {
        return (
            <View style={[styles.container, styles.centerContent, { backgroundColor: theme.colors.background }]}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
        );
    }

    if (error) {
        return (
            <View style={[styles.container, styles.centerContent, { backgroundColor: theme.colors.background }]}>
                <Text style={[styles.errorText, { color: theme.colors.error }]}>
                    Failed to load batch
                </Text>
            </View>
        );
    }

    if (!publicBatch) {
        return null;
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <ScrollView
                style={{ backgroundColor: theme.colors.surface }}
                showsVerticalScrollIndicator={false}
            >
                <PublicJournalTimeline />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    centerContent: {
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    errorText: {
        fontSize: 16,
        textAlign: 'center',
    },
});

