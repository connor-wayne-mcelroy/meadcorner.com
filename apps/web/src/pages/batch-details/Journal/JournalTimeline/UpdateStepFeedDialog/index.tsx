import { ConfirmDialog } from '../../../../../components/ConfirmDialog';
import { useDeleteStepFeed } from './useDeleteStepFeed';
import type { StepFeedRow } from '../../../../../api/stepFeeds';

interface UpdateStepFeedDialogProps {
  open: boolean;
  onClose: () => void;
  batchId: number;
  stepFeed: StepFeedRow;
}

export function UpdateStepFeedDialog({
  open,
  onClose,
  batchId,
  stepFeed,
}: UpdateStepFeedDialogProps) {
  const deleteMutation = useDeleteStepFeed({
    batchId,
    onSuccess: onClose,
  });

  const pre = Number(stepFeed.preFeedingSg).toFixed(3);
  const post = Number(stepFeed.postFeedingSg).toFixed(3);

  return (
    <ConfirmDialog
      open={open}
      title="Delete Step Feeding"
      description={`Delete the step feed from ${pre} → ${post}? This will remove it from the journal and update the batch's ABV.`}
      onClose={onClose}
      onConfirm={() => deleteMutation.mutate(stepFeed.id)}
      isSubmitting={deleteMutation.isPending}
    />
  );
}
