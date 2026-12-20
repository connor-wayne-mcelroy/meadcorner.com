import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ChartData } from 'chart.js';
import type { BatchHydrometerAttachment } from '../../../../api/hydrometers';

let lastData: ChartData<'line'> | undefined;
vi.mock('react-chartjs-2', () => ({
  Line: ({ data }: { data: ChartData<'line'> }) => {
    lastData = data;
    return <div>chart</div>;
  },
}));

import { HydrometerChart } from './HydrometerChart';

const emptyAttachment = { id: 1, endedAt: null, hydrometer: { name: 'RAPT Pill' }, series: [] } as unknown as BatchHydrometerAttachment;

describe('HydrometerChart', () => {
  it('charts Journal gravity and temperatures before the device has reported', () => {
    render(
      <HydrometerChart
        attachments={[emptyAttachment]}
        manualReadings={[{ date: '2026-10-10T00:00:00Z', specificGravity: 1.1 }]}
        manualTemperatures={[
          { date: '2026-10-12T00:00:00Z', temperature: 20, unit: 'C' },
          { date: '2026-10-11T00:00:00Z', temperature: 70, unit: 'F' },
        ]}
        unit="F"
        bucketSeconds={3600}
      />,
    );
    expect(screen.getByText(/No readings from your hydrometer on this batch yet/)).toBeTruthy();
    expect(screen.getByText('chart')).toBeTruthy();
    const temps = lastData?.datasets.find((d) => d.label === 'Journal temperature');
    expect(temps?.yAxisID).toBe('temp');
    expect(temps?.data).toEqual([
      { x: '2026-10-11T00:00:00Z', y: 70 },
      { x: '2026-10-12T00:00:00Z', y: 68 },
    ]);
    expect(lastData?.datasets.some((d) => d.label === 'Journal gravity')).toBe(true);
  });

  it('shows only the note when there is nothing to chart', () => {
    render(<HydrometerChart attachments={[emptyAttachment]} manualReadings={[]} unit="F" bucketSeconds={3600} />);
    expect(screen.getByText(/No readings from your hydrometer on this batch yet/)).toBeTruthy();
    expect(screen.queryByText('chart')).toBeNull();
  });
});
