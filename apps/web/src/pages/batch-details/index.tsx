import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Container, Box, Tabs, Tab, Alert, CircularProgress, Typography } from '@mui/material';
import { ArrowForward } from '@mui/icons-material';
import { TabPanel } from './TabPanel';
import { lazyWithReload } from '../../utils/lazyWithReload';
import { Journal } from './Journal';
import { Header } from './Header';
import { NextUp } from './NextUp';
import { useBatch } from './useBatch';
import { useUnits } from './useUnits';

const Recipe = lazyWithReload(() => import('./Recipe').then((m) => ({ default: m.Recipe })));
const Insights = lazyWithReload(() => import('./Insights').then((m) => ({ default: m.Insights })));

interface BatchDetailsProps {
  initialTab?: number;
  showSteps?: boolean;
}

export function BatchDetails({ initialTab = 0, showSteps = false }: BatchDetailsProps) {
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState(initialTab);

  const { data: batch, isLoading: batchLoading, error: batchError } = useBatch(Number(id));
  const { data: units = [], isLoading: unitsLoading } = useUnits();

  const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const handleTabChangeWrapper = (tabIndex: number) => {
    setActiveTab(tabIndex);
  };

  if (batchLoading || unitsLoading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (batchError) {
    return (
      <Container maxWidth="lg" sx={{ mt: 2 }}>
        <Alert severity="error">
          {batchError instanceof Error ? batchError.message : 'An error occurred'}
        </Alert>
      </Container>
    );
  }

  if (!batch) {
    return (
      <Container maxWidth="lg" sx={{ mt: 2 }}>
        <Alert severity="info">Batch not found.</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 2 }}>
      <Header batch={batch} />

      {showSteps && (
        <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="body2" color="text.secondary">
            1. Define recipe
          </Typography>
          <ArrowForward fontSize="small" />
          <Typography variant="body2" color="text.secondary">
            2. Start logging events
          </Typography>
        </Box>
      )}

      <NextUp batchId={batch.id} />

      <Box
        sx={{
          mb: 4,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Box>
          <Tabs value={activeTab} onChange={handleTabChange}>
            <Tab id="batch-tab-0" aria-controls="batch-tabpanel-0" label="Journal" />
            <Tab id="batch-tab-1" aria-controls="batch-tabpanel-1" label="Recipe" />
            <Tab id="batch-tab-2" aria-controls="batch-tabpanel-2" label="Insights" />
          </Tabs>
        </Box>

        <TabPanel value={activeTab} index={0}>
          <Journal batch={batch} units={units} />
        </TabPanel>

        <TabPanel value={activeTab} index={1}>
          <Recipe batch={batch} units={units} />
        </TabPanel>

        <TabPanel value={activeTab} index={2}>
          <Insights batch={batch} handleTabChangeWrapper={handleTabChangeWrapper} />
        </TabPanel>
      </Box>
    </Container>
  );
}
