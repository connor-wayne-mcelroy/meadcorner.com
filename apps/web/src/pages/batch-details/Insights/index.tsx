import { Box, Typography, Paper, Alert, CircularProgress } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { FermentationChart } from './FermentationChart';
import { TemperatureChart } from './TemperatureChart';
import { FermentationSummaryCard } from './FermentationSummaryCard';
import { formatABV } from './FermentationSummaryUtils';
import { Icons } from '../../../components/Icons';
import type { MeadBatch } from '../../../api/batches';
import { getTemperatureReadings } from '../../../api/temperatureReadings';
import { getFermentationStats, type FermentationStats } from '../../../api/fermentationStats';
import { formatVolumeDisplay } from '../../../utils/volumeUtils';
import { useUnits } from '../useUnits';
import { HydrometerSection } from './hydrometer/HydrometerSection';
import { useBatchHydrometerReadings } from './hydrometer/useBatchHydrometers';

interface InsightsProps {
  batch: MeadBatch;
  handleTabChangeWrapper: (tabIndex: number) => void;
}

export function Insights({ batch, handleTabChangeWrapper }: InsightsProps) {
  const { data: units } = useUnits();

  const { data: temperatureReadings = [] } = useQuery({
    queryKey: ['temperature-readings', batch.id],
    queryFn: () => getTemperatureReadings(batch.id),
  });

  // Once a batch has hydrometer data, the Hydrometer chart also shows the
  // Journal's gravity and temperature readings, so the two older charts step
  // aside. Until that data loads (or if it fails), they stay.
  const { data: hydrometerReadings } = useBatchHydrometerReadings(batch.id);
  const chartsConsolidated = (hydrometerReadings?.attachments.length ?? 0) > 0;

  const {
    data: fermentationStats,
    isLoading: statsLoading,
    error: statsError,
  } = useQuery({
    queryKey: ['fermentationStats', batch.id],
    queryFn: () => getFermentationStats(batch.id),
    // Readings logged on another device change these, and the app-wide
    // staleTime is Infinity: bound it so opening Insights again picks them up.
    staleTime: 60_000,
  });

  // Web and the API deploy independently, so this bundle can run against the
  // previous API for a window. The types say these fields are always present;
  // at runtime, for that window, they are not, and resolving the series to
  // empty would blank the chart even though the legacy readings field still
  // carries the data.
  const stats = fermentationStats as Partial<FermentationStats> | undefined;
  const isLegacyStats = stats !== undefined && stats.gravitySeries === undefined;

  // Readings and step feed pre/post gravities merged into one chronological
  // series, so every metric below sees the measurements a step feed carries.
  const gravitySeries = stats?.gravitySeries ?? stats?.readings ?? [];

  const unit = units?.find((unit) => unit.id === batch.preferredVolumeUnitId);

  if (statsLoading) {
    return (
      <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (statsError && !fermentationStats) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="error">
          {statsError instanceof Error ? statsError.message : 'Failed to load readings data'}
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 4 }}>
      <Typography variant="h5" color="text.primary" gutterBottom>
        Batch Insights
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Deep dive into your batch&apos;s fermentation data and performance metrics
      </Typography>

      {/* Key Metrics Grid */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2,1fr)', md: 'repeat(5,1fr)' },
          mb: 3,
        }}
      >
        {[
          [
            'Batch age',
            Math.floor((Date.now() - Date.parse(batch.startDate)) / 86400000) + ' days',
          ],
          ['Volume', formatVolumeDisplay(batch.gallons, unit)],
          ['ABV', formatABV(stats?.abv ?? null)],
          ['Public views', batch.publicViewCount ?? 0],
          ['Public imports', batch.publicImportCount ?? 0],
        ].map(([label, value]) => (
          <Box key={label} sx={{ py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
            <Typography variant="h5" component="div">
              {value}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {label}
            </Typography>
          </Box>
        ))}
      </Box>
      {stats && (stats.stepFeedCount ?? 0) > 0 && stats.effectiveOG != null && (
        <Typography mb={2}>
          Adjusted OG {stats.effectiveOG.toFixed(3)} · {stats.stepFeedCount} step feed
          {stats.stepFeedCount === 1 ? '' : 's'}
        </Typography>
      )}
      {/* Fermentation Summary */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
          Fermentation Summary
        </Typography>
        <FermentationSummaryCard
          batch={batch}
          readings={gravitySeries}
          stats={isLegacyStats ? undefined : fermentationStats}
          onTabChange={handleTabChangeWrapper}
        />
      </Box>

      {/* Hydrometer (beta; renders only for users with a hydrometer) */}
      <HydrometerSection
        batch={batch}
        manualReadings={gravitySeries}
        manualTemperatures={temperatureReadings}
      />

      {!chartsConsolidated && (
        <>
          {/* Fermentation Chart */}
          <Box sx={{ mb: 4 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
              <Icons.reading sx={{ mr: 1 }} />
              Specific Gravity Over Time
            </Typography>
            <Paper square sx={{ bgcolor: 'transparent', py: 1 }}>
              <FermentationChart readings={gravitySeries} />
            </Paper>
          </Box>

          {/* Temperature Chart */}
          <Box sx={{ mb: 4 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
              <Icons.temperature sx={{ mr: 1 }} />
              Temperature Over Time
            </Typography>
            <Paper square sx={{ bgcolor: 'transparent', py: 1 }}>
              <TemperatureChart readings={temperatureReadings} />
            </Paper>
          </Box>
        </>
      )}
    </Box>
  );
}
