import { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  TimeScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import type { ChartOptions, ChartData, ChartDataset } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Box, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { convertTemp } from '../../../utils/temperature';
import type { TemperatureReading } from '../../../api/temperatureReadings';
import type { TemperatureUnit } from '../../../schemas/temperatureReadings';
import 'chartjs-adapter-date-fns';

ChartJS.register(
  CategoryScale,
  TimeScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
);

interface TemperatureChartProps {
  readings: TemperatureReading[];
}

export function TemperatureChart({ readings }: TemperatureChartProps) {
  const sorted = useMemo(
    () => [...readings].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [readings]
  );

  const defaultUnit: TemperatureUnit = sorted.length > 0 ? sorted[sorted.length - 1].unit : 'F';
  const [displayUnit, setDisplayUnit] = useState<TemperatureUnit>(defaultUnit);

  const data = useMemo(() => {
    return sorted.map((r) => ({
      timestamp: new Date(r.date).getTime(),
      value: convertTemp(r.temperature, r.unit, displayUnit),
    }));
  }, [sorted, displayUnit]);

  if (readings.length === 0) {
    return (
      <Box sx={{ width: '100%', height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          No temperature readings yet. Add one from the Journal tab to see the trend.
        </Typography>
      </Box>
    );
  }

  const datasets: ChartDataset<'line', (number | null)[]>[] = [
    {
      label: `Temperature (\u00b0${displayUnit})`,
      data: data.map((d) => d.value),
      borderColor: '#1E88E5',
      backgroundColor: '#1E88E5',
      tension: 0.1,
      yAxisID: 'y',
    },
  ];

  const chartData: ChartData<'line'> = {
    labels: data.map(d => d.timestamp),
    datasets,
  };

  const options: ChartOptions<'line'> = {
    maintainAspectRatio: false,
    scales: {
      y: {
        ticks: {
          callback: (value) => `${value}\u00b0${displayUnit}`,
        },
      },
      x: {
        type: 'time',
        time: { unit: 'day' },
      },
    },
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
        <ToggleButtonGroup
          value={displayUnit}
          exclusive
          size="small"
          onChange={(_, value) => { if (value) setDisplayUnit(value); }}
        >
          <ToggleButton value="F">&deg;F</ToggleButton>
          <ToggleButton value="C">&deg;C</ToggleButton>
        </ToggleButtonGroup>
      </Box>
      <Box sx={{ width: '100%', height: 400, position: 'relative' }}>
        <Line data={chartData} options={options} />
      </Box>
    </Box>
  );
}
