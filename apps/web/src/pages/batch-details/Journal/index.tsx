import { useState } from 'react';
import { Box } from '@mui/material';
import { AddLogFab } from './AddLogFab';
import { JournalTimeline } from './JournalTimeline';
import { BottlingChecklist } from './BottlingChecklist';
import type { Unit } from '../../../api/units';
import type { MeadBatch } from '../../../api/batches';

interface JournalProps {
  batch: MeadBatch;
  units: Unit[];
}

export function Journal({ batch, units }: JournalProps) {
  const [addLogDialogOpen, setAddLogDialogOpen] = useState(false);
  const batchId = batch.id;

  return (
    <Box sx={{ position: 'relative', pb: 8 }}>
      <BottlingChecklist batch={batch} />

      <JournalTimeline
        batchId={batchId}
        units={units}
      />

      <AddLogFab
        open={addLogDialogOpen}
        onOpen={() => setAddLogDialogOpen(true)}
        onClose={() => setAddLogDialogOpen(false)}
        batchId={batchId}
        units={units}
      />
    </Box>
  );
}
