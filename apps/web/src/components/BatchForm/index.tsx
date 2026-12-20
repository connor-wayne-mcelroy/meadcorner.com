import { Box } from '@mui/material';
import { useFormContext, Controller } from 'react-hook-form';
import type { CreateMeadBatch } from '../../schemas/batch';
import { ColorPicker } from '../ColorPicker';
import { VolumeInput } from './VolumeInput';
import { BasicInfoFields } from './BasicInfoFields';
import { FermentationFields } from './FermentationFields';

interface BatchFormProps {
  isPending: boolean;
}

export function BatchForm({ isPending }: BatchFormProps) {
  const { control } = useFormContext<CreateMeadBatch>();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
      <BasicInfoFields isPending={isPending} />
      
      <VolumeInput isPending={isPending} />

      <Controller
        name="color"
        control={control}
        render={({ field }) => (
          <ColorPicker
            value={field.value}
            onChange={field.onChange}
            disabled={isPending}
          />
        )}
      />

      <FermentationFields isPending={isPending} />
    </Box>
  );
} 