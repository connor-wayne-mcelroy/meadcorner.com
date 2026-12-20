import { Box, Typography } from '@mui/material';
import { insightsApi } from '../../../api/insights';
import { Section, Empty } from './Section';
import { MonthlyBars } from './MonthlyBars';
export function TastingFeedbackSection() {
  return (
    <Section title="Tasting feedback" name="tasting-feedback" load={insightsApi.getTastingFeedback}>
      {({ avgRating, ratingsOverTime, recentNotes }) =>
        ratingsOverTime.length || recentNotes.length ? (
          <>
            <Typography>Average rating · {avgRating.toFixed(1)} / 5</Typography>
            <MonthlyBars
              ratings
              series={ratingsOverTime.map(({ month, avgRating }) => ({ month, value: avgRating }))}
            />
            {recentNotes.length > 0 && (
              <Typography variant="subtitle1" component="h3">
                Recent tasting notes
              </Typography>
            )}
            {recentNotes.slice(0, 5).map((note, i) => (
              <Box
                key={i}
                sx={{ py: 1.5, borderBottom: 1, borderColor: 'divider', overflowWrap: 'anywhere' }}
              >
                <Typography fontWeight={600}>
                  {note.batchName} · {note.rating}/5
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {new Date(note.date).toLocaleDateString()}
                </Typography>
                <Typography variant="body2">{note.notes}</Typography>
              </Box>
            ))}
          </>
        ) : (
          <Empty>No tasting notes yet.</Empty>
        )
      }
    </Section>
  );
}
