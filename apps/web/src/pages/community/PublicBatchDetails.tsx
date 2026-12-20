import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Box,
  Tabs,
  Tab,
  Alert,
  CircularProgress,
  Typography,
  Button,
} from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { TabPanel } from '../batch-details/TabPanel';
import { usePublicBatch } from '../../hooks/usePublicBatch';
import { useUnits } from '../batch-details/useUnits';
import { PublicBatchRecipe } from './PublicBatchRecipe';
import { PublicBatchJournal } from './PublicBatchJournal';
import { OwnerBadge } from '../../components/OwnerBadge';
import { BatchComments } from '../../components/BatchComments';

export function PublicBatchDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(0);

  const batchId = id ? Number(id) : undefined;
  const { data: batch, isLoading: batchLoading, error: batchError } = usePublicBatch(batchId);
  const { data: units = [], isLoading: unitsLoading } = useUnits();

  const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  if (batchLoading || unitsLoading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (batchError) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4 }}>
        <Alert severity="error">
          {batchError instanceof Error ? batchError.message : 'An error occurred'}
        </Alert>
      </Container>
    );
  }

  if (!batch) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4 }}>
        <Alert severity="info">Batch not found.</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4 }}>
      <Box sx={{ mb: 2 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/community')}>
          Back to Community
        </Button>
      </Box>

      {/* Batch Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 'medium', mb: 1 }}>
          {batch.batch.name}
        </Typography>
        <OwnerBadge
          owner={
            (
              batch as {
                owner?: {
                  username: string;
                  displayName: string | null;
                  avatarUrl: string | null;
                } | null;
              }
            ).owner ?? null
          }
          size="md"
          sx={{ mb: 1 }}
        />
        {batch.batch.description && (
          <Typography variant="body1" color="text.secondary">
            {batch.batch.description}
          </Typography>
        )}
      </Box>

      <Paper
        elevation={3}
        sx={{
          mb: 4,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={activeTab} onChange={handleTabChange}>
            <Tab label="Recipe" />
            <Tab label="Journal" />
          </Tabs>
        </Box>

        <TabPanel value={activeTab} index={0}>
          <PublicBatchRecipe batch={batch} batchId={batchId!} />
        </TabPanel>

        <TabPanel value={activeTab} index={1}>
          <PublicBatchJournal batch={batch} units={units} />
        </TabPanel>
      </Paper>

      {batchId !== undefined && <BatchComments batchId={batchId} />}
    </Container>
  );
}
