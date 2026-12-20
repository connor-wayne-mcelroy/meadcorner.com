import { Box, Typography } from '@mui/material';
import { insightsApi } from '../../../api/insights';
import { useMe } from '../../../hooks/useMe';
import { useUnits } from '../../batch-details/useUnits';
import { formatVolumeDisplay } from '../../../utils/volumeUtils';
import { Section } from './Section';

export function OverviewSection() {
  const { data: user } = useMe();
  const { data: units } = useUnits();
  const unit = units?.find((u) => u.id === user?.preferredVolumeUnitId);
  return (
    <Section title="Overview" name="insights-overview" load={insightsApi.getOverview}>
      {(o) => {
        const metrics = [
          ['Total batches', o.totalBatches],
          ['Total volume', formatVolumeDisplay(o.totalGallonsBrewed, unit)],
          ['Active fermentations', o.activeFermentations],
          ['Completed fermentations', o.completedFermentations],
          ['Average batch size', formatVolumeDisplay(o.avgBatchSize, unit)],
          ['Total bottles', o.totalBottles],
          ['Average rating', o.avgRating ? o.avgRating.toFixed(1) : '—'],
          [
            'Public batches',
            o.percentPublicBatches == null ? '—' : o.percentPublicBatches.toFixed(1) + '%',
          ],
          ['Public views', o.totalPublicViews ?? '—'],
          ['Public imports', o.totalPublicImports ?? '—'],
        ];
        return (
          <Box
            component="dl"
            sx={{
              m: 0,
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(2,1fr)', sm: 'repeat(5,1fr)' },
            }}
          >
            {metrics.map(([label, value]) => (
              <Box
                key={label}
                sx={{
                  display: 'flex',
                  flexDirection: 'column-reverse',
                  justifyContent: 'flex-end',
                  gap: 0.5,
                  py: 1.5,
                  pr: 1,
                  borderBottom: 1,
                  borderColor: 'divider',
                }}
              >
                <Typography component="dt" variant="body2" color="text.secondary">
                  {label}
                </Typography>
                <Typography component="dd" variant="h5" m={0}>
                  {value}
                </Typography>
              </Box>
            ))}
          </Box>
        );
      }}
    </Section>
  );
}
