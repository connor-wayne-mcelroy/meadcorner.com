import { BATCH_NAME_LIMIT, BATCH_DESCRIPTION_LIMIT } from '@/schemas/batch';
import { useAppTheme } from '@/theme';
import { FormField } from '@/components/ui/Fields';
import { Controller, type FieldErrors, useFormContext } from 'react-hook-form';
import type { CreateMeadBatch } from '../../schemas/batch';

interface FormFieldsProps {
  isSubmitting: boolean;
  errors: FieldErrors<CreateMeadBatch>;
}

export function FormFields({ isSubmitting, errors }: FormFieldsProps) {
  const { control } = useFormContext<CreateMeadBatch>();
  const theme = useAppTheme();
  return (
    <>
      <Controller
        name="name"
        control={control}
        render={({ field: { onChange, value } }) => (
          <FormField
            label="Batch Name *"
            placeholder="e.g. Peach Cyser"
            value={value}
            onChangeText={onChange}
            editable={!isSubmitting}
            autoFocus
            maxLength={BATCH_NAME_LIMIT}
            error={errors?.name?.message}
            style={{ color: theme.colors.text }}
          />
        )}
      />

      <Controller
        name="description"
        control={control}
        render={({ field: { onChange, value } }) => (
          <FormField
            label="Description"
            placeholder="e.g. A sweet and fruity cyser made with peaches"
            value={value || ''}
            onChangeText={onChange}
            editable={!isSubmitting}
            multiline
            maxLength={BATCH_DESCRIPTION_LIMIT}
            error={errors?.description?.message}
            style={{ color: theme.colors.text }}
          />
        )}
      />
    </>
  );
}
