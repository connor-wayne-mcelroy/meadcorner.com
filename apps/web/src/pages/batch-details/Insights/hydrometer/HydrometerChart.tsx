import { useMemo } from 'react';
import {
  Chart as ChartJS,
  TimeScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from 'chart.js';
import type { ChartData, ChartOptions } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Box, Typography } from '@mui/material';
import 'chartjs-adapter-date-fns';
import type { BatchHydrometerAttachment } from '../../../../api/hydrometers';
import type { TemperatureUnit } from '../../../../schemas/temperatureReadings';
import { convertTemp } from '../../../../utils/temperature';
import { outageGapMs, timeBounds, toLinePoints } from './linePoints';

ChartJS.register(TimeScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

const DEVICE_COLORS = ['#F5A623', '#7B61FF', '#26A69A', '#EF5350'];
const MANUAL_COLOR = '#5D4037';

type Point = { x: string; y: number | null };

// A temperature logged in the Journal. Each keeps the unit it was entered in.
export type ManualTemperature = { date: string; temperature: number; unit: TemperatureUnit };

interface Props {
  attachments: BatchHydrometerAttachment[];
  manualReadings: { date: string; specificGravity: number }[];
  manualTemperatures?: ManualTemperature[];
  unit: TemperatureUnit;
  // Bucket width the API used; long batches have buckets wider than 12 hours.
  bucketSeconds: number | null;
}

export function HydrometerChart({ attachments, manualReadings, manualTemperatures = [], unit, bucketSeconds }: Props) {
  const hasDeviceData = attachments.some((a) => a.series.some((p) => p.readingCount > 0));
  // This chart stands in for the older gravity and temperature charts, so it
  // draws whenever there's anything at all, device readings or not.
  const hasAnyData = hasDeviceData || manualReadings.length > 0 || manualTemperatures.length > 0;

  const data = useMemo<ChartData<'line', Point[]>>(() => {
    const maxGap = outageGapMs(bucketSeconds);
    const datasets: ChartData<'line', Point[]>['datasets'] = [];
    attachments.forEach((attachment, index) => {
      const color = DEVICE_COLORS[index % DEVICE_COLORS.length];
      const label = `${attachment.hydrometer.name}${attachment.endedAt ? ' (detached)' : ''}`;
      // Lines connect across empty buckets and break only at real outages
      // (see toLinePoints); small points keep isolated readings visible.
      datasets.push({
        label: `${label}: gravity`,
        data: toLinePoints(attachment.series.map((p) => ({ bucketStart: p.bucketStart, value: p.specificGravity })), maxGap),
        borderColor: color,
        backgroundColor: color,
        yAxisID: 'sg',
        pointRadius: 2,
        pointHitRadius: 6,
        borderWidth: 2,
        spanGaps: false,
        tension: 0.2,
      });
      if (attachment.series.some((p) => p.temperatureC !== null)) {
        datasets.push({
          label: `${label}: temperature`,
          data: toLinePoints(attachment.series.map((p) => ({
            bucketStart: p.bucketStart,
            value: p.temperatureC === null ? null : Math.round(convertTemp(p.temperatureC, 'C', unit) * 10) / 10,
          })), maxGap),
          borderColor: color,
          backgroundColor: color,
          borderDash: [6, 4],
          yAxisID: 'temp',
          // Hollow and wider than the gravity dot, so a lone temperature
          // reading that lands on the same spot still shows as a ring around it.
          pointBackgroundColor: 'transparent',
          pointBorderWidth: 1.5,
          pointRadius: 4,
          pointHitRadius: 6,
          borderWidth: 1.5,
          spanGaps: false,
          tension: 0.2,
        });
      }
    });
    if (manualReadings.length > 0) {
      datasets.push({
        label: 'Journal gravity',
        data: manualReadings.map((r) => ({ x: r.date, y: r.specificGravity })),
        borderColor: MANUAL_COLOR,
        backgroundColor: MANUAL_COLOR,
        yAxisID: 'sg',
        showLine: false,
        pointRadius: 5,
        pointHoverRadius: 7,
      });
    }
    if (manualTemperatures.length > 0) {
      datasets.push({
        label: 'Journal temperature',
        data: [...manualTemperatures]
          .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
          .map((r) => ({ x: r.date, y: Math.round(convertTemp(r.temperature, r.unit, unit) * 10) / 10 })),
        borderColor: MANUAL_COLOR,
        backgroundColor: 'transparent',
        yAxisID: 'temp',
        showLine: false,
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7,
      });
    }
    return { datasets };
  }, [attachments, manualReadings, manualTemperatures, unit, bucketSeconds]);

  const bounds = useMemo(
    () => timeBounds(
      attachments.flatMap((a) => a.series.map((p) => p.bucketStart)),
      [...manualReadings.map((r) => r.date), ...manualTemperatures.map((r) => r.date)],
    ),
    [attachments, manualReadings, manualTemperatures],
  );

  const options = useMemo<ChartOptions<'line'>>(() => ({
    maintainAspectRatio: false,
    interaction: { mode: 'nearest', intersect: false },
    plugins: {
      legend: { position: 'bottom' },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const value = ctx.parsed.y;
            if (value === null || value === undefined) return '';
            return ctx.dataset.yAxisID === 'temp'
              ? `${ctx.dataset.label} ${value.toFixed(1)}°${unit}`
              : `${ctx.dataset.label} ${value.toFixed(3)}`;
          },
        },
      },
    },
    scales: {
      x: {
        type: 'time',
        time: { tooltipFormat: 'MMM d, h:mm a' },
        // Explicit bounds keep empty edge buckets (outages) on the axis.
        ...(bounds ? { min: bounds.min, max: bounds.max } : {}),
      },
      sg: {
        type: 'linear',
        position: 'left',
        title: { display: true, text: 'Specific gravity' },
        ticks: { callback: (value) => Number(value).toFixed(3) },
      },
      temp: {
        type: 'linear',
        position: 'right',
        title: { display: true, text: `Temperature (°${unit})` },
        grid: { drawOnChartArea: false },
      },
    },
  }), [unit, bounds]);

  const noDeviceNote = (
    <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', px: 2, py: hasAnyData ? 1 : 0 }}>
      No readings from your hydrometer on this batch yet. RAPT&apos;s free plan forwards a reading every 6 hours.
    </Typography>
  );

  if (!hasAnyData) {
    return (
      <Box sx={{ height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {noDeviceNote}
      </Box>
    );
  }

  return (
    <>
      {!hasDeviceData && noDeviceNote}
      <Box sx={{ height: 320 }}>
        <Line data={data} options={options} />
      </Box>
    </>
  );
}
