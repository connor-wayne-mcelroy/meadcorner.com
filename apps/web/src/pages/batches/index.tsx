import { Container, Alert, Box } from '@mui/material';
import { AiSetup } from '../../components/AiSetup';
import { useState, useMemo } from 'react';
import { BatchList } from './BatchList';
import { useBatches } from './useBatches';
import { BatchDialogs, type BatchDialog } from './BatchDialogs';
import { lazyWithReload } from '../../utils/lazyWithReload';

const NoBatchesYet = lazyWithReload(() =>
  import('./NoBatchesYet').then((m) => ({ default: m.NoBatchesYet }))
);

export function Batches() {
  const { data: batches, error, isLoading } = useBatches();

  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'name-asc' | 'name-desc'>('newest');
  const [dialog, setDialog] = useState<BatchDialog>(null);

  const filteredBatches = useMemo(() => {
    if (!batches) return [];

    const filtered = batches.filter((b) =>
      b.name.toLowerCase().includes(filter.trim().toLowerCase())
    );

    const sorted = filtered.sort((a, b) => {
      switch (sort) {
        case 'newest':
          return new Date(b.startDate).getTime() - new Date(a.startDate).getTime();
        case 'oldest':
          return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'name-desc':
          return b.name.localeCompare(a.name);
        default:
          return 0;
      }
    });

    return sorted;
  }, [batches, filter, sort]);

  if (error && !batches) {
    return (
      <Container maxWidth="lg">
        <Alert severity="error" sx={{ mt: 2 }}>
          {error instanceof Error ? error.message : 'An error occurred'}
        </Alert>
      </Container>
    );
  }

  if (isLoading) {
    return (
      <Container maxWidth="lg">
        <Alert severity="info" sx={{ mt: 2 }}>
          Loading batches...
        </Alert>
      </Container>
    );
  }

  if (!batches) {
    return null;
  }

  return (
    <Container maxWidth="lg" sx={{ py: 2 }}>
      <Box sx={{ mb: 2 }}>
        <AiSetup />
      </Box>
      {batches.length === 0 ? <NoBatchesYet /> : <BatchList
        batches={filteredBatches}
        filter={filter}
        onFilterChange={setFilter}
        sort={sort}
        onSortChange={setSort}
        onCreateNew={() => setDialog('blank')}
        onOpenWizard={() => setDialog('wizard')}
      />}

      <BatchDialogs active={dialog} onClose={() => setDialog(null)} />
    </Container>
  );
}
