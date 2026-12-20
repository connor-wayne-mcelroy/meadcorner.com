import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let mockBottlings: unknown[] = [];
const sorbate = { date: '2026-11-06T12:00:00.000Z', ingredientName: 'Potassium Sorbate', categoryName: 'Other' };
let mockAdditions: unknown[] = [sorbate];

vi.mock('../../../../api/readings', () => ({
  getReadings: async () => [
    { date: '2026-11-01T12:00:00.000Z', specificGravity: 1.01, isFinal: false },
    { date: '2026-11-05T12:00:00.000Z', specificGravity: 1.004, isFinal: false },
  ],
}));
vi.mock('../../../../api/nutrientAdditions', () => ({
  getNutrientAdditions: async () => mockAdditions,
}));
vi.mock('../../../../api/stepFeeds', () => ({ getStepFeeds: async () => [] }));
vi.mock('../../../../api/bottlings', () => ({ getBottlings: async () => mockBottlings }));

import { BottlingChecklist } from './index';

function renderChecklist(fermentationCompleted = false, fermentationCompletedAt: string | null = null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <BottlingChecklist batch={{ id: 3, fermentationCompleted, fermentationCompletedAt }} />
    </QueryClientProvider>,
  );
  return client;
}

describe('BottlingChecklist', () => {
  beforeEach(() => {
    mockBottlings = [];
    mockAdditions = [sorbate];
  });

  it('summarises warnings and expands to show each check', async () => {
    renderChecklist();
    expect(await screen.findByText('Before you bottle')).toBeInTheDocument();
    expect(screen.getByText('1 thing to check')).toBeInTheDocument();

    await userEvent.click(screen.getByText('Before you bottle'));
    expect(screen.getByText('Gravity is stable')).toBeVisible();
    expect(screen.getByText(/dropped from 1.010 to 1.004/)).toBeVisible();
    expect(screen.getByText('Carbonation plan')).toBeVisible();
  });

  it('starts expanded once fermentation is marked complete', async () => {
    renderChecklist(true);
    expect(await screen.findByText('Gravity is stable')).toBeVisible();
  });

  it('ignores a completion date left over after fermentation was unmarked complete', async () => {
    mockAdditions = [{ date: '2026-11-08T12:00:00.000Z', ingredientName: 'Clover', categoryName: 'Honey' }];
    renderChecklist(false, '2026-11-07T12:00:00.000Z');
    await userEvent.click(await screen.findByText('Before you bottle'));
    expect(screen.getByText(/feed during active fermentation/)).toBeVisible();
  });

  it('uses the completion date while fermentation is marked complete', async () => {
    mockAdditions = [{ date: '2026-11-08T12:00:00.000Z', ingredientName: 'Clover', categoryName: 'Honey' }];
    renderChecklist(true, '2026-11-07T12:00:00.000Z');
    expect(await screen.findByText(/^Clover was added with no sorbate or sulfite/)).toBeVisible();
    expect(screen.queryByText(/feed during active fermentation/)).toBeNull();
  });

  it('gives the accordion region a single id', async () => {
    renderChecklist(true);
    await screen.findByText('Gravity is stable');
    const header = screen.getByRole('button', { name: /Before you bottle/ });
    const regionId = header.getAttribute('aria-controls');
    expect(regionId).toBeTruthy();
    expect(document.querySelectorAll(`[id="${regionId}"]`)).toHaveLength(1);
  });

  it('is hidden once the batch has been bottled', async () => {
    mockBottlings = [{ id: 1 }];
    const client = renderChecklist();
    // Let every query resolve before asserting absence.
    await waitFor(() => expect(client.getQueryData(['bottlings', 3])).toEqual(mockBottlings));
    await waitFor(() => expect(client.isFetching()).toBe(0));
    expect(screen.queryByText('Before you bottle')).toBeNull();
  });
});
