import { DatePicker } from '@/components/DatePicker';
import type { CreateNote } from '@/schemas/notes';
import { useAppTheme } from '@/theme';
import { FormField } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import { Controller, useFormContext } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

interface NoteFormProps {
  isPending: boolean;
}

export function NoteForm({
  isPending,
}: NoteFormProps) {
  const theme = useAppTheme();
  const { control, formState: { errors } } = useFormContext<CreateNote>();

  return (
    <View>
      <Controller
        name="title"
        control={control}
        render={({ field: { onChange, value } }) => (
          <FormField
            placeholder="Title (optional)"
            value={value || ''}
            onChangeText={onChange}
            leftIcon={<Icon name="title" type="material" size={20} color={theme.colors.muted} />}
            containerStyle={styles.titleInput}
            maxLength={255}
            error={errors?.title?.message}
            disabled={isPending}
            style={{ color: theme.colors.text }}
          />
        )}
      />

      <Controller
        name="content"
        control={control}
        render={({ field: { onChange, value } }) => (
          <FormField
            placeholder="Note content"
            value={value || ''}
            onChangeText={onChange}
            multiline
            numberOfLines={6}
            leftIcon={<Icon name="note" type="material" size={20} color={theme.colors.muted} />}
            containerStyle={styles.contentInput}
            maxLength={10000}
            error={errors?.content?.message}
            disabled={isPending}
            style={{ color: theme.colors.text }}
          />
        )}
      />

      <Controller
        name="date"
        control={control}
        render={({ field: { onChange, value } }) => (
          <DatePicker
            value={value || ''}
            onChange={onChange}
            label="Date"
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  titleInput: {
    marginBottom: 16,
  },
  contentInput: {
    marginBottom: 16,
  },
});
