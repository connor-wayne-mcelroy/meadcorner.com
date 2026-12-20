import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { ActionButton } from '@/components/ui/Actions';
import React from 'react';
import {
    Keyboard,
    KeyboardAvoidingView,
    ScrollView,
    StyleSheet,
    TouchableWithoutFeedback,
    View
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

interface CreateFormProps {
    onClose: () => void;
    actionButton: {
        title: string;
        onPress: () => void;
        disabled: boolean;
        loading: boolean;
    };
    children: React.ReactNode;
}

export function CreateForm({
    onClose,
    actionButton,
    children,
}: CreateFormProps) {
    const insets = useSafeAreaInsets();
    const theme = useAppTheme();
    return (
        <SafeAreaView style={[styles.container,{backgroundColor:theme.colors.background}]}>
            <KeyboardAvoidingView
                style={styles.container}
                behavior="padding"
            >
                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
                        {/* Header */}
                        <View style={[styles.header, { borderColor: theme.colors.divider }]}>
                            <Icon
                                name="close"
                                type="material"
                                size={24}
                                onPress={onClose}
                            />

                            <ActionButton
                                title={actionButton.title}
                                disabled={actionButton.disabled}
                                loading={actionButton.loading}
                                onPress={actionButton.onPress}
                            />
                        </View>

                        {/* Content */}
                        <ScrollView
                            contentContainerStyle={[
                                styles.contentContainer,
                                { paddingBottom: 42 + insets.bottom }
                            ]}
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

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    contentContainer: {
        padding: 16,
    },
});
