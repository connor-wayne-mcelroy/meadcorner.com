import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MeadBatch } from '../../../api/batches';

let mockHydrometerReadings: { attachments: unknown[] } | undefined;

vi.mock('./hydrometer/useBatchHydrometers', () => ({
  useBatchHydrometerReadings: () => ({ data: mockHydrometerReadings }),
}));
vi.mock('./hydrometer/HydrometerSection', () => ({ HydrometerSection: () => <div>Hydrometer section</div> }));
vi.mock('./FermentationChart', () => ({ FermentationChart: () => <div>Old gravity chart</div> }));
vi.mock('./TemperatureChart', () => ({ TemperatureChart: () => <div>Old temperature chart</div> }));
vi.mock('./FermentationSummaryCard', () => ({ FermentationSummaryCard: () => null }));
vi.mock('../useUnits', () => ({ useUnits: () => ({ data: [] }) }));
vi.mock('../../../api/temperatureReadings', () => ({ getTemperatureReadings: async () => [] }));
vi.mock('../../../api/fermentationStats', () => ({
  getFermentationStats: async () => ({ gravitySeries: [], hasEnoughData: true, abv: null }),
}));

import { Insights } from './index';

const batch = { id: 7, name: 'Just water', startDate: '2026-10-18T00:00:00.000Z', gallons: 1 } as unknown as MeadBatch;

function renderInsights() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Insights batch={batch} handleTabChangeWrapper={() => {}} />
    </QueryClientProvider>,
  );
}

describe('Insights chart consolidation', () => {
  beforeEach(() => {
    mockHydrometerReadings = undefined;
  });

  it('keeps the older charts until hydrometer data has loaded', async () => {
    renderInsights();
    expect(await screen.findByText('Old gravity chart')).toBeTruthy();
    expect(screen.getByText('Old temperature chart')).toBeTruthy();
  });

  it('keeps the older charts on a batch that never had a hydrometer', async () => {
    mockHydrometerReadings = { attachments: [] };
    renderInsights();
    expect(await screen.findByText('Old gravity chart')).toBeTruthy();
    expect(screen.getByText('Old temperature chart')).toBeTruthy();
  });

  it('leaves only the hydrometer chart once the batch has hydrometer data', async () => {
    mockHydrometerReadings = { attachments: [{ id: 1 }] };
    renderInsights();
    expect(await screen.findByText('Hydrometer section')).toBeTruthy();
    expect(screen.queryByText('Old gravity chart')).toBeNull();
    expect(screen.queryByText('Old temperature chart')).toBeNull();
  });
});
