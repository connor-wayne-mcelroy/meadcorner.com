import { useAppTheme } from '@/theme';
import { FormField } from '@/components/ui/Fields';
import React, { useState } from 'react';
import { TouchableOpacity } from 'react-native';
import DateTimePickerModal from "react-native-modal-datetime-picker";

interface DatePickerProps {
    value: string;
    onChange: (date: string) => void;
    label: string;
    disabled?: boolean;
    errorMessage?: string;
    maximumDate?: Date;
    minimumDate?: Date;
}

export function DatePicker({
    value,
    onChange,
    label,
    disabled,
    errorMessage,
    maximumDate = new Date(),
    minimumDate,
}: DatePickerProps) {
    const [showPicker, setShowPicker] = useState(false);
    const theme = useAppTheme();
    const hasValue = value && value.trim() !== '';
    const displayValue = hasValue ? new Date(value).toLocaleDateString() : '';
    const pickerDate = hasValue ? new Date(value) : new Date();

    return (
        <>
            <TouchableOpacity onPress={() => !disabled && setShowPicker(true)}>
                <FormField
                    label={label}
                    value={displayValue}
                    placeholder={hasValue ? undefined : "Select a date"}
                    editable={false}
                    onPressIn={() => !disabled && setShowPicker(true)}
                    rightIcon={{ name: 'calendar-today', type: 'material', color: theme.colors.muted }}
                    error={errorMessage}
                    style={{ color: theme.colors.muted }}
                />
            </TouchableOpacity>

            <DateTimePickerModal
                isVisible={showPicker}
                mode="date"
                onConfirm={(date) => {
                    onChange(date.toISOString());
                    setShowPicker(false);
                }}
                onCancel={() => setShowPicker(false)}
                date={pickerDate}
                maximumDate={maximumDate}
                minimumDate={minimumDate}
            />
        </>
    );
} 