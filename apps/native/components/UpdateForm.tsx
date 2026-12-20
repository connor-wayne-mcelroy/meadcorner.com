import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { ActionButton } from '@/components/ui/Actions';
import React from 'react';
import {
    Keyboard,
    KeyboardAvoidingView,
    ScrollView,
    TouchableWithoutFeedback,
    View
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

interface UpdateFormProps {
    onClose: () => void;
    actionButton: {
        title: string;
        onPress: () => void;
        disabled?: boolean;
        loading?: boolean;
    };
    children: React.ReactNode;
    onDelete: () => void;
}

export function UpdateForm({
    onClose,
    actionButton,
    children,
    onDelete,
}: UpdateFormProps) {
    const insets = useSafeAreaInsets();
    const theme = useAppTheme();
    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                style={styles.container}
                behavior="padding"
            >
                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
                        {/* Header */}
                        <View style={[styles.header, { borderColor: theme.colors.divider }]}>
                            <View style={styles.headerLeft}>
                                <Icon
                                    name="close"
                                    type="material"
                                    size={24}
                                    onPress={onClose}
                                    style={styles.closeButton}
                                />


                                <Icon
                                    name="delete"
                                    type="material"
                                    size={24}
                                    onPress={onDelete}
                                    color={theme.colors.error}
                                    style={{ marginLeft: 8 }}
                                />
                            </View>

                            <ActionButton
                                title={actionButton.title}
                                variant="solid"
                                disabled={actionButton.disabled}
                                loading={actionButton.loading}
                                onPress={actionButton.onPress}
                            />
                        </View>

                        {/* Content */}
                        <ScrollView
                            contentContainerStyle={[styles.contentContainer, { paddingBottom: 42 + insets.bottom }]}
                            keyboardShouldPersistTaps="handled"
                        >
                            {children}
                        </ScrollView>
                    </View>
                </TouchableWithoutFeedback>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = {
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        alignItems: 'center' as const,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    headerLeft: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
    },
    closeButton: {
        padding: 8,
        justifyContent: 'center' as const,
        alignItems: 'center' as const,
        marginRight: 8,
    },
    contentContainer: {
        padding: 16,
    },
};
