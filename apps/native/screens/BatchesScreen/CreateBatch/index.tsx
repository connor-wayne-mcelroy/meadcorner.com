import { useMe } from '@/hooks/useMe';
import { useUnits } from '@/screens/BatchDetails/hooks/useUnits';
import { useAppTheme } from '@/theme';
import { ActionButton } from '@/components/ui/Actions';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { CreateBatchForm } from './CreateBatchForm';

interface CreateBatchModalContentProps {
    onClose: () => void;
}

export function CreateBatch({ onClose }: CreateBatchModalContentProps) {
    const theme = useAppTheme();
    const { data: user, isPending: mePending, isError: meError } = useMe();
    const { data: units, isPending: unitsPending, isError: unitsError } = useUnits();

    if (mePending || unitsPending) {
        return (
            <View style={[styles.centerContent, { backgroundColor: theme.colors.background }]}>
                <ActivityIndicator size="large" />
                <Text style={[styles.loadingText, { color: theme.colors.muted }]}>Loading...</Text>
            </View>
        );
    }

    if (meError || unitsError) {
        return (
            <View style={[styles.centerContent, { backgroundColor: theme.colors.background }]}>
                <Text style={{ fontWeight: 'bold', fontSize: 18 }}>Error</Text>
                <Text style={{ marginTop: 8 }}>
                    An error occurred while loading the data. Please try again later.
                </Text>
                <ActionButton title="Close" onPress={onClose} />
            </View>
        );
    }

    // Find user's preferred unit
    const preferred = units.find((u) => u.id === user.preferredVolumeUnitId);
    if (!preferred) {
        return (
            <View style={[styles.centerContent, { backgroundColor: theme.colors.background }]}>
                <Text style={{ fontWeight: 'bold', fontSize: 18 }}>Error</Text>
                <Text style={{ marginTop: 8 }}>
                    Somehow, your preferred volume unit was not found. Please contact support.
                </Text>
                <ActionButton title="Close" onPress={onClose} />
            </View>
        );
    }

    return <CreateBatchForm preferredVolumeUnit={preferred} onClose={onClose} />;
}

const styles = StyleSheet.create({
    centerContent: {
        flex: 1,
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 200,
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
    },
});
