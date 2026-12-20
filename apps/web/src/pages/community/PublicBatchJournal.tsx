import { Box } from '@mui/material';
import type { PublicBatch } from '../../api/batches';
import { RecentActivity } from '../../components/shared/RecentActivity';

interface PublicBatchJournalProps {
  batch: PublicBatch;
  units: unknown[];
}

export function PublicBatchJournal({ batch }: PublicBatchJournalProps) {
  return (
    <Box sx={{ p: 3 }}>
      <RecentActivity batch={batch} inline />
    </Box>
  );
}

