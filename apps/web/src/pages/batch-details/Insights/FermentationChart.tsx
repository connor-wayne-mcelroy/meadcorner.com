import { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  TimeScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import type { ChartOptions, ChartData, ChartDataset } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Box } from '@mui/material';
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

// Any gravity measurement, whether logged as a standalone reading or carried by
// a step feed's pre/post SG pair.
interface GravityObservation {
  date: string;
  specificGravity: number;
}

interface FermentationChartProps {
  readings: GravityObservation[];
}

export function FermentationChart({ readings }: FermentationChartProps) {
  const data = useMemo(() => {
    return readings.map((reading) => ({
      specificGravity: reading.specificGravity,
      timestamp: new Date(reading.date).getTime(),
    }));
  }, [readings]);

  const datasets: ChartDataset<'line', (number | null)[]>[] = [
    {
      label: 'Specific Gravity',
      data: data.map(d => d.specificGravity),
      borderColor: '#8884d8',
      backgroundColor: '#8884d8',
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
        display: false,
      },
      x: {
        type: 'time',
        time: {
          unit: 'day'
        }
      }
    },
  };

  return (
    <Box sx={{ width: '100%', height: 400, position: 'relative' }}>
      <Line data={chartData} options={options} />
    </Box>
  );
} 
