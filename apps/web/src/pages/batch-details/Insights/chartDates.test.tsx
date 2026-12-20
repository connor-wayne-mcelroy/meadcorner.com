import { render } from '@testing-library/react';
import { _adapters } from 'chart.js';
import { expect, it, vi } from 'vitest';
import type { TemperatureReading } from '../../../api/temperatureReadings';
import { FermentationChart } from './FermentationChart';
import { TemperatureChart } from './TemperatureChart';
import { HydrometerChart } from './hydrometer/HydrometerChart';

type LineProps = {
  data: { labels?: number[] };
  options: { scales: { x: { time: { tooltipFormat?: string } } } };
};
const line = vi.hoisted(() => vi.fn<(_props: LineProps) => null>(() => null));
vi.mock('react-chartjs-2', () => ({ Line: line }));

it('preserves separate readings on the same day and formats hydrometer tooltips', () => {
  const dates = ['2026-10-07T08:15:00Z', '2026-10-07T09:30:00Z'];
  const readings = dates.map(date => ({ date, specificGravity: 1.01 }));
  const temperatures = dates.map(date => ({ date, temperature: 20, unit: 'C' } as TemperatureReading));
  render(<>
    <FermentationChart readings={readings} />
    <TemperatureChart readings={[...temperatures].reverse()} />
    <HydrometerChart attachments={[]} manualReadings={readings} unit="C" bucketSeconds={null} />
  </>);

  const adapter = new _adapters._date();
  const [gravity, temperature, hydrometer] = line.mock.calls.map(([props]) => props);
  for (const chart of [gravity, temperature]) {
    expect(chart.data.labels?.map(t => adapter.parse(t))).toEqual(dates.map(Date.parse));
  }
  const format = hydrometer.options.scales.x.time.tooltipFormat!;
  const stamp = new Date(2026, 9, 7, 13, 5).getTime();
  expect(adapter.format(stamp, format)).toBe('Oct 7, 1:05 PM');
  expect(adapter.parse(dates[0])).toBe(Date.parse(dates[0]));
});
