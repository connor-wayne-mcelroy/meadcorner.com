import { DatePicker } from '@/components/DatePicker';
import type { CreatePhoto } from '@/schemas/photos';
import { pickPhoto, type PhotoSource } from '@/utils/pickPhoto';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { Icon } from '@/components/ui/Icon';
import { FormField } from '@/components/ui/Fields';
import { ActionButton } from '@/components/ui/Actions';
import { Controller, useFormContext } from 'react-hook-form';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';

interface PhotoFormProps {
  showDelete?: boolean;
  onDelete?: () => void;
  isProcessing?: boolean;
  /** Lets an Android capture interrupted by the system find its way back. */
  recoveryTarget?: string;
}

export function PhotoForm({
  showDelete = false,
  onDelete,
  isProcessing = false,
  recoveryTarget,
}: PhotoFormProps) {
  const { control, setValue, watch } = useFormContext<CreatePhoto>();
  const theme = useAppTheme();
  const imageUri = watch('url');

  const pickImage = async (source: PhotoSource) => {
    const uri = await pickPhoto(source, {
      quality: 0.4,
      allowsEditing: true,
      aspect: [1, 1],
    }, recoveryTarget);
    if (uri) {
      setValue('url', uri, { shouldDirty: true });
    }
  };

  return (
    <View>
      {imageUri ? (
        <View>
          <Image source={{ uri: imageUri }} style={styles.preview} />
          {isProcessing && (
            <AppText style={[styles.processingText, { color: theme.colors.muted }]}>
              Processing image for optimal display...
            </AppText>
          )}
        </View>
      ) : (
        <View
          style={[styles.imagePicker, {
            borderColor: theme.colors.muted,
            backgroundColor: theme.colors.background
          }]}
        >
          <TouchableOpacity
            style={styles.imagePickerOption}
            onPress={() => pickImage('camera')}
            accessibilityRole="button"
            accessibilityLabel="Take photo"
          >
            <Icon name="photo-camera" type="material" size={40} color={theme.colors.muted} />
            <AppText style={[styles.imagePickerText, { color: theme.colors.muted }]}>Take Photo</AppText>
          </TouchableOpacity>
          <View style={[styles.imagePickerDivider, { backgroundColor: theme.colors.subtle }]} />
          <TouchableOpacity
            style={styles.imagePickerOption}
            onPress={() => pickImage('library')}
            accessibilityRole="button"
            accessibilityLabel="Choose from library"
          >
            <Icon name="photo-library" type="material" size={40} color={theme.colors.muted} />
            <AppText style={[styles.imagePickerText, { color: theme.colors.muted }]}>Choose from Library</AppText>
          </TouchableOpacity>
        </View>
      )}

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

      <Controller
        name="caption"
        control={control}
        render={({ field: { onChange, value }, fieldState: { error } }) => (
          <FormField
            placeholder="Add a caption (optional)"
            value={value || ""}
            onChangeText={onChange}
            multiline
            numberOfLines={2}
            leftIcon={<Icon name="note" type="material" size={20} color={theme.colors.muted} />}
            containerStyle={styles.input}
            maxLength={10000}
            error={error?.message}
            style={{ color: theme.colors.muted }}
          />
        )}
      />

      {showDelete && onDelete && (
        <ActionButton
          title="Delete Photo"
          onPress={onDelete}
          variant="outline"
          buttonStyle={[styles.deleteButton, { borderColor: theme.colors.error }]}
          titleStyle={[styles.deleteButtonText, { color: theme.colors.error }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    marginBottom: 16,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  dateText: {
    marginLeft: 8,
    fontSize: 16,
  },
  preview: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 16,
  },
  processingText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
    fontStyle: 'italic',
  },
  imagePicker: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    borderWidth: 2,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: 16,
  },
  imagePickerOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  imagePickerDivider: {
    width: 1,
    marginVertical: 24,
  },
  imagePickerText: {
    fontSize: 16,
    marginTop: 8,
    textAlign: 'center',
  },
  deleteButton: {
    marginTop: 16,
  },
  deleteButtonText: {},
}); 