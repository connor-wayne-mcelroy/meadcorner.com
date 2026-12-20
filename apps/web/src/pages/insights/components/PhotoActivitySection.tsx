import { Box, Typography } from '@mui/material';
import { insightsApi } from '../../../api/insights';
import { Section, Empty } from './Section';
import { MonthlyBars } from './MonthlyBars';
export function PhotoActivitySection() {
  return (
    <Section title="Photo activity" name="photo-activity" load={insightsApi.getPhotoActivity}>
      {({ totalPhotos, uploadsOverTime, topBatchesByPhotos }) =>
        totalPhotos ? (
          <>
            <Typography>Total photos · {totalPhotos}</Typography>
            <MonthlyBars
              series={uploadsOverTime.map(({ month, count }) => ({ month, value: count }))}
            />
            {topBatchesByPhotos.length > 0 && (
              <Typography variant="subtitle1" component="h3">
                Batches with the most photos
              </Typography>
            )}
            {topBatchesByPhotos.slice(0, 5).map(({ name, count }, i) => (
              <Box
                key={i}
                sx={{
                  py: 1.5,
                  borderBottom: 1,
                  borderColor: 'divider',
                  display: 'flex',
                  justifyContent: 'space-between',
                  overflowWrap: 'anywhere',
                }}
              >
                <Typography>{name}</Typography>
                {count}
              </Box>
            ))}
          </>
        ) : (
          <Empty>No photos yet.</Empty>
        )
      }
    </Section>
  );
}
