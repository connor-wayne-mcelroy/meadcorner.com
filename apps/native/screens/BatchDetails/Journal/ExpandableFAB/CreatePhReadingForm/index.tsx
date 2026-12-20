import { CreateForm } from '@/components/CreateForm';
import {
  phReadingDefaults,
  createPhReadingSchema,
  type CreatePhReading,
} from '@/schemas/phReadings';
import { PhReadingForm } from '@/screens/BatchDetails/Journal/components/PhReadingForm';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { useCreatePhReading } from './useCreatePhReading';

interface CreatePhReadingFormProps {
  batchId: number;
  onClose: () => void;
}

export function CreatePhReadingForm({ batchId, onClose }: CreatePhReadingFormProps) {
  const methods = useForm<CreatePhReading>({
    resolver: zodResolver(createPhReadingSchema),
    defaultValues: phReadingDefaults(),
  });

  const createPhReadingMutation = useCreatePhReading(batchId, {
    onSuccess: () => {
      methods.reset();
      onClose();
    },
  });

  const handleSubmit = methods.handleSubmit((data) => {
    createPhReadingMutation.mutate(data);
  });

  const handleClose = () => {
    onClose();
  };

  return (
    <CreateForm
      onClose={handleClose}
      actionButton={{
        title: 'Add pH Reading',
        onPress: handleSubmit,
        disabled: createPhReadingMutation.isPending || !methods.formState.isValid,
        loading: createPhReadingMutation.isPending,
      }}
    >
      <FormProvider {...methods}>
        <PhReadingForm isPending={createPhReadingMutation.isPending} isEditMode={false} />
      </FormProvider>
    </CreateForm>
  );
}
