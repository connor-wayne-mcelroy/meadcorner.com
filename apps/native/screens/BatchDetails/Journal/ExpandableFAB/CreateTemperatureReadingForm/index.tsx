import { CreateForm } from '@/components/CreateForm';
import {
  createTemperatureReadingSchema,
  temperatureReadingDefaults,
  type CreateTemperatureReading,
} from '@/schemas/temperatureReadings';
import { TemperatureReadingForm } from '@/screens/BatchDetails/Journal/components/TemperatureReadingForm';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { useCreateTemperatureReading } from './useCreateTemperatureReading';

interface CreateTemperatureReadingFormProps {
  batchId: number;
  onClose: () => void;
}

export function CreateTemperatureReadingForm({
  batchId,
  onClose,
}: CreateTemperatureReadingFormProps) {
  const methods = useForm<CreateTemperatureReading>({
    resolver: zodResolver(createTemperatureReadingSchema),
    defaultValues: temperatureReadingDefaults(),
  });

  const createMutation = useCreateTemperatureReading(batchId, {
    onSuccess: () => {
      methods.reset();
      onClose();
    },
  });

  const handleSubmit = methods.handleSubmit((data) => {
    createMutation.mutate(data);
  });

  return (
    <CreateForm
      onClose={onClose}
      actionButton={{
        title: 'Add Temperature Reading',
        onPress: handleSubmit,
        disabled: createMutation.isPending || !methods.formState.isValid,
        loading: createMutation.isPending,
      }}
    >
      <FormProvider {...methods}>
        <TemperatureReadingForm isPending={createMutation.isPending} isEditMode={false} />
      </FormProvider>
    </CreateForm>
  );
}
