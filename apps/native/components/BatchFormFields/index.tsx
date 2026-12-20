import { useAppTheme } from '@/theme';
import { Checkbox } from '@/components/ui/Actions';
import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import type { CreateMeadBatch } from '../../schemas/batch';
import { DatePicker } from '../DatePicker';
import { ColorPicker } from './ColorPicker';
import { FormFields } from './FormFields';
import { VolumeInput } from './VolumeInput';

interface BatchFormFieldsProps {
    isSubmitting: boolean;
}

export function BatchFormFields({ isSubmitting }: BatchFormFieldsProps) {
    const { control, formState: { errors }, watch } = useFormContext<CreateMeadBatch>();
    const fermentationCompleted = watch('fermentationCompleted');
    const theme = useAppTheme();
    return (
        <>
            <FormFields isSubmitting={isSubmitting} errors={errors} />

            <VolumeInput isPending={isSubmitting} />

            <Controller
                name="startDate"
                control={control}
                render={({ field: { onChange, value } }) => (
                    <DatePicker
                        value={value}
                        onChange={onChange}
                        label="Start Date"
                        disabled={isSubmitting}
                        errorMessage={errors?.startDate?.message}
                    />
                )}
            />

            <Controller
                name="color"
                control={control}
                render={({ field: { onChange, value } }) => (
                    <ColorPicker
                        value={value}
                        onChange={onChange}
                        disabled={isSubmitting}
                    />
                )}
            />

            <Controller
                name="fermentationCompleted"
                control={control}
                render={({ field: { onChange, value } }) => (
                    <Checkbox
                        title="Fermentation Completed"
                        size={24}
                        textStyle={{ fontSize: 16, color: theme.colors.text }}
                        checked={!!value}
                        onPress={() => !isSubmitting && onChange(!value)}
                        disabled={isSubmitting}
                        style={{ paddingLeft: 0, marginLeft: 0 }}
                    />
                )}
            />

            {fermentationCompleted && (
                <Controller
                    name="fermentationCompletedAt"
                    control={control}
                    render={({ field: { onChange, value } }) => (
                        <DatePicker
                            value={value || ''}
                            onChange={onChange}
                            label="Fermentation Completed Date"
                            disabled={isSubmitting}
                            errorMessage={errors?.fermentationCompletedAt?.message}
                        />
                    )}
                />
            )}
        </>
    );
}