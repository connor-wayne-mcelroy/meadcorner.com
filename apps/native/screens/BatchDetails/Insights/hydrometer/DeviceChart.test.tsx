import type { BatchHydrometerAttachment } from '@/api/hydrometers';

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { DeviceChart } from './DeviceChart';

function attachment(series: BatchHydrometerAttachment['series']): BatchHydrometerAttachment {
  return {
    id: 42,
    startedAt: '2026-10-18T00:00:00.000Z',
    endedAt: null,
    gravityOffset: 0,
    isBackfill: false,
    hydrometer: { id: 1, name: 'RAPT Pill', brand: 'rapt_pill', status: 'reporting', lastReadingAt: null, lastBattery: null },
    latest: null,
    change24h: null,
    series,
  } as unknown as BatchHydrometerAttachment;
}

function renderChart(props: Partial<React.ComponentProps<typeof DeviceChart>>) {
  return render(
    <DeviceChart
      attachments={[attachment([])]}
      manualReadings={[]}
      manualTemperatures={[]}
      unit="F"
      width={360}
      bucketSeconds={3600}
      {...props}
    />,
  );
}

describe('DeviceChart', () => {
  it('still charts Journal readings before the device has reported', () => {
    renderChart({
      manualReadings: [
        { date: '2026-10-10T00:00:00Z', specificGravity: 1.1 },
        { date: '2026-10-17T00:00:00Z', specificGravity: 1.02 },
      ],
      manualTemperatures: [{ date: '2026-10-12T00:00:00Z', temperature: 20, unit: 'C' }],
    });
    expect(screen.getByText(/No readings from your hydrometer on this batch yet/)).toBeTruthy();
    expect(screen.getByLabelText('Hydrometer gravity and temperature chart')).toBeTruthy();
    expect(screen.getByText('Journal gravity readings')).toBeTruthy();
    expect(screen.getByText('Journal temperatures (°F)')).toBeTruthy();
  });

  it('shows only the note when there is nothing to chart', () => {
    renderChart({});
    expect(screen.getByText(/No readings from your hydrometer on this batch yet/)).toBeTruthy();
    expect(screen.queryByLabelText('Hydrometer gravity and temperature chart')).toBeNull();
  });

  it('labels dates between the ends of the time axis', () => {
    // 400 wide leaves room for three labels between the ends, a week apart.
    renderChart({
      width: 400,
      manualReadings: [
        { date: '2026-10-01T12:00:00Z', specificGravity: 1.1 },
        { date: '2026-10-29T12:00:00Z', specificGravity: 1.0 },
      ],
    });
    // SVG text isn't reachable by getByText, so read the rendered tree.
    const tree = JSON.stringify(screen.toJSON());
    for (const label of ['Oct 1', 'Oct 8', 'Oct 15', 'Oct 22', 'Oct 29']) {
      expect(tree).toContain(`"${label}"`);
    }
  });
});
