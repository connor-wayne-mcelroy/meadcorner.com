import { daysToFinalGravity, summarizeReadings } from '@meadcorner/brewing/readingSummary';
import { type GravityObservation } from '@meadcorner/brewing/measurements';
import { Box, Paper, Typography, Link, Chip } from '@mui/material';
import {
  formatSG,
  formatPercentage,
  formatDays,
  getStatusColor,
} from './FermentationSummaryUtils';
import type { MeadBatch } from '../../../api/batches';
import type { FermentationStats } from '../../../api/fermentationStats';
import { FermentationStatusChip } from '../../../components/FermentationStatusChip';
import { describeFermentationStatus } from '../../../utils/fermentationStatus';

interface FermentationSummaryProps {
  batch: MeadBatch;
  readings: GravityObservation[];
  stats?: FermentationStats;
  onTabChange?: (tabIndex: number) => void;
}

export function FermentationSummaryCard({
  batch,
  readings,
  stats,
  onTabChange,
}: FermentationSummaryProps) {
  // The server accounts for feeds and deliberately withholds metrics when
  // the measured OG is missing. Never replace those nulls with estimates.
  const metrics = stats ?? summarizeReadings(readings);
  const startSG = metrics?.og ?? null;
  const finalSG = metrics?.fg ?? null;
  const attenuation = metrics?.attenuation ?? null;
  const fermentationRate = metrics?.fermentationRate ?? null;
  const serverStatus = stats?.status;
  const completed = serverStatus ? serverStatus.state === 'complete' : batch.fermentationCompleted;
  const daysToFG = daysToFinalGravity(
    readings,
    batch.startDate,
    completed ? batch.fermentationCompletedAt : null
  );
  const status = completed || readings.some((reading) => reading.isFinal)
    ? 'Fermentation Complete'
    : readings.length ? 'Fermenting' : 'No readings';
  const statusDisplay = describeFermentationStatus(serverStatus, batch.fermentationCompleted);

  const handleAddReading = (e: React.MouseEvent) => {
    e.preventDefault();
    onTabChange?.(0); // Switch to Journal tab
  };

  return (
    <Paper square sx={{ py: 2, bgcolor: 'transparent', borderBottom: 1, borderColor: 'divider' }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)', md: 'repeat(6, 1fr)' },
          gap: 3,
          alignItems: 'center',
          justifyItems: 'center',
        }}
      >
        {/* Start SG */}
        <Box>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Start SG
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 500 }}>
            {formatSG(startSG)}
            {startSG === null && (
              <Link
                href="#"
                onClick={handleAddReading}
                sx={{ ml: 1, fontSize: '0.875rem', display: 'block' }}
              >
                Add reading
              </Link>
            )}
          </Typography>
        </Box>
        {/* Final SG */}
        <Box>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Final SG
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 500 }}>
            {formatSG(finalSG)}
          </Typography>
        </Box>
        {/* Fermentation Rate */}
        <Box>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Fermentation Rate
          </Typography>
          <Typography
            variant="h6"
            sx={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: 0.5 }}
          >
            {/* Comes from the API rather than the first and last points of the
                series: on a step-fed batch those bracket a sugar addition, so
                the local subtraction understates the rate or goes negative. */}
            {(() => {
              if (fermentationRate == null) return '--';
              return (
                <>
                  {fermentationRate.toFixed(2)}
                  <Typography
                    component="span"
                    variant="caption"
                    color="text.secondary"
                    sx={{ ml: 0.5 }}
                  >
                    SG pts/day
                  </Typography>
                </>
              );
            })()}
          </Typography>
        </Box>
        {/* Attenuation */}
        <Box>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Attenuation
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 500 }}>
            {formatPercentage(attenuation)}
          </Typography>
        </Box>
        {/* Days to FG */}
        <Box>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Days to FG
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 500 }}>
            {formatDays(daysToFG)}
          </Typography>
        </Box>
        {/* Status */}
        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Status
          </Typography>
          {serverStatus ? (
            <FermentationStatusChip
              status={serverStatus}
              fermentationCompleted={batch.fermentationCompleted}
            />
          ) : (
            <Chip label={status} color={getStatusColor(status)} sx={{ fontWeight: 500 }} />
          )}
        </Box>
      </Box>
      {serverStatus && statusDisplay && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          {statusDisplay.explanation}
          {statusDisplay.staleness && ` ${statusDisplay.staleness}`}
        </Typography>
      )}
    </Paper>
  );
}
