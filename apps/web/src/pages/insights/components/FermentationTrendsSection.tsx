import { Section, Empty } from './Section';
import { fermentationSummary } from '@meadcorner/brewing/insights';
import { Box, Typography } from '@mui/material';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { insightsApi } from '../../../api/insights';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export function FermentationTrendsSection() {
  return (
    <Section
      title="Fermentation trends"
      name="fermentation-trends"
      load={insightsApi.getFermentationTrends}
    >
      {(trends) => {
        const { avgABV, totalReadings } = fermentationSummary(trends);
        const datasets = trends
          .filter((t) => t.sgReadings.length >= 2)
          .map(({ sgReadings, name }, i) => {
            const readings = sgReadings
              .map((r) => ({ time: Date.parse(r.date), sg: r.sg }))
              .sort((a, b) => a.time - b.time);
            const color = ['#414E90', '#24646B', '#955106', '#893870', '#257B8C'][i % 5];
            return {
              label: name,
              borderColor: color,
              backgroundColor: color,
              borderWidth: 2,
              pointRadius: 3,
              data: readings.map(({ time, sg }) => ({
                x: (time - readings[0].time) / 86400000,
                y: sg,
              })),
            };
          });
        return (
          <>
            <Typography variant="body2" color="text.secondary">
              {totalReadings} readings · Average ABV{' '}
              {avgABV == null ? '—' : avgABV.toFixed(1) + '%'}
            </Typography>
            {datasets.length ? (
              <Box sx={{ height: 300, mt: 2 }}>
                <Line
                  aria-label="Specific gravity over time"
                  data={{ datasets }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                      x: {
                        type: 'linear',
                        title: { display: true, text: 'Days since first reading' },
                      },
                      y: { title: { display: true, text: 'Specific gravity' } },
                    },
                    plugins: { legend: { position: 'bottom' } },
                  }}
                />
              </Box>
            ) : (
              <Empty>Log at least two gravity readings in a batch to see its trend.</Empty>
            )}
          </>
        );
      }}
    </Section>
  );
}
