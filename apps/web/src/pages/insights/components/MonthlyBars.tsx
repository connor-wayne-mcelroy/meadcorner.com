import { Box, Typography } from '@mui/material';
import { recentMonths } from '@meadcorner/brewing/insights';
export function MonthlyBars({
  series,
  ratings = false,
}: {
  series: { month: string; value: number }[];
  ratings?: boolean;
}) {
  const rows = recentMonths(series, series.length);
  const scale = ratings ? 5 : Math.max(1, ...rows.map((row) => row.value));
  if (!rows.length) return null;
  return (
    <Box sx={{ my: 2 }}>
      <Typography variant="subtitle1" component="h3">
        {ratings ? 'Average rating by month' : 'Photo uploads by month'}
      </Typography>
      <Box component="ul" sx={{ listStyle: 'none', maxHeight: 260, overflowY: 'auto', m: 0, p: 0 }}>
        {rows.map(({ month, label, value }) => (
          <Box
            component="li"
            key={month}
            sx={{
              display: 'grid',
              gridTemplateColumns: '65px 1fr 48px',
              gap: 1,
              alignItems: 'center',
              py: 0.6,
            }}
          >
            <Typography variant="body2" color="text.secondary">
              {label}
            </Typography>
            <Box sx={{ bgcolor: 'divider' }}>
              <Box
                sx={{ height: 6, width: (100 * value) / scale + '%', bgcolor: 'primary.main' }}
              />
            </Box>
            <Typography variant="body2" textAlign="right">
              {value.toFixed(ratings ? 1 : 0)}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
