import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { ActionButton } from '@/components/ui/Actions';
import { SearchField } from '@/components/ui/Fields';
import React from 'react';
import {
    Keyboard,
    KeyboardAvoidingView,
    TouchableWithoutFeedback,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface SearchFormProps {
    onClose: () => void;
    actionButton?: {
        title: string;
        onPress: () => void;
    };
    searchPlaceholder?: string;
    searchQuery: string;
    onSearchChange: (query: string) => void;
    headerContent?: React.ReactNode;
    children: React.ReactNode;
}

export function SearchForm({
    onClose,
    actionButton,
    searchPlaceholder,
    searchQuery,
    onSearchChange,
    headerContent,
    children,
}: SearchFormProps) {
    const theme = useAppTheme();

    const handleClose = () => {
        onClose();
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior="padding"
            >
                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <View style={{ flex: 1 }}>
                        {/* Header */}
                        {actionButton && (
                            <View
                                style={{
                                    flexDirection: 'row',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    paddingHorizontal: 16,
                                    paddingTop: 12,
                                }}
                            >
                                <Icon
                                    name="close"
                                    type="material"
                                    size={24}
                                    onPress={handleClose}
                                />

                                <ActionButton
                                    title={actionButton.title}
                                    variant="solid"
                                    onPress={actionButton.onPress}
                                />
                            </View>
                        )}

                        {/* Search Bar */}
                        <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
                            <SearchField
                                placeholder={searchPlaceholder}
                                onChangeText={onSearchChange}
                                value={searchQuery || ''}
                                containerStyle={{
                                    backgroundColor: 'transparent',
                                    borderTopWidth: 0,
                                    borderBottomWidth: 0,
                                    paddingHorizontal: 0,
                                }}
                                frameStyle={{ backgroundColor: theme.colors.surface }}
                            />
                        </View>

                        {/* Header Content - Sticky */}
                        {headerContent && (
                            <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
                                {headerContent}
                            </View>
                        )}

                        {children}
                    </View>
                </TouchableWithoutFeedback>
            </KeyboardAvoidingView>
        </SafeAreaView>

    );
} 