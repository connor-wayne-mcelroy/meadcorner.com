import { SuspenseOutlet } from '../../components/SuspenseOutlet';
import { lazyWithReload } from '../../utils/lazyWithReload';

const CreateBatchDialog = lazyWithReload(() =>
  import('./CreateBatchDialog').then((m) => ({ default: m.CreateBatchDialog }))
);
const BeginnerBatchWizard = lazyWithReload(() =>
  import('./BeginnerBatchWizard').then((m) => ({ default: m.BeginnerBatchWizard }))
);

export type BatchDialog = 'blank' | 'wizard' | null;

export function BatchDialogs({ active, onClose }: { active: BatchDialog; onClose: () => void }) {
  return (
    <SuspenseOutlet>
      {active === 'blank' && <CreateBatchDialog open onClose={onClose} />}
      {active === 'wizard' && <BeginnerBatchWizard open onClose={onClose} />}
    </SuspenseOutlet>
  );
}
