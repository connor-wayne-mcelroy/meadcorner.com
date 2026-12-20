import { CreateForm } from '@/components/CreateForm';
import type { CreateBottling } from '@/schemas/bottlings';
import { bottlingDefaults, createBottlingSchema } from '@/schemas/bottlings';
import { BottlingFormFields } from '@/screens/BatchDetails/Journal/components/BottlingFormFields';
import { useCarbonationTypes } from '@/components/Journal/useCarbonationTypes';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { useUnits } from '../../../hooks/useUnits';
import { useCreateBottling } from './useCreateBottling';

interface CreateBottlingFormProps {
  batchId: number;
  onClose: () => void;
}

export function CreateBottlingForm({ batchId, onClose }: CreateBottlingFormProps) {
  const { data: carbonationTypes = [], isLoading: carbonationTypesLoading } = useCarbonationTypes();
  const { data: units = [] } = useUnits();

  const methods = useForm<CreateBottling>({
    defaultValues: bottlingDefaults(),
    resolver: zodResolver(createBottlingSchema),
    mode: 'onChange',
  });

  const createBottlingMutation = useCreateBottling(batchId, onClose);

  const onSubmit: Parameters<typeof methods.handleSubmit>[0] = (data) => {
    createBottlingMutation.mutate(data);
  };

  const handleClose = () => {
    methods.reset();
    onClose();
  };

  const isSubmitting = createBottlingMutation.isPending;

  return (
    <CreateForm
      onClose={handleClose}
      actionButton={{
        title: 'Add Bottling',
        onPress: methods.handleSubmit(onSubmit),
        disabled: isSubmitting || !methods.formState.isValid || !methods.formState.isDirty,
        loading: isSubmitting,
      }}
    >
      <FormProvider {...methods}>
        <BottlingFormFields
          isPending={isSubmitting}
          units={units}
          carbonationTypes={carbonationTypes}
          carbonationTypesLoading={carbonationTypesLoading}
        />
      </FormProvider>
    </CreateForm>
  );
}
