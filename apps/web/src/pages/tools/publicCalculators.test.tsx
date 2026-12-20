import { ABVCalculatorPage } from './ABVCalculatorPage';
import { StepFeedCalculatorPage } from './StepFeedCalculatorPage';
import type { ReactNode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// The calculators are public. Anything they request beyond the public units
// list would come back 401/403 for a visitor and send them to sign-in, so these
// tests watch every account-backed API the calculators can reach.

type FakeUser = { uid: string; emailVerified: boolean } | null;
let currentUser: FakeUser = null;

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ currentUser, loading: false }),
}));

vi.mock('../../api/users', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/users')>()),
  getMe: vi.fn(() => Promise.resolve({ id: 'u1', preferredVolumeUnitId: null })),
}));
vi.mock('../../api/batches', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/batches')>()),
  getBatches: vi.fn(() => Promise.resolve([])),
}));
vi.mock('../../api/ingredients', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/ingredients')>()),
  getIngredients: vi.fn(() => Promise.resolve([])),
}));
vi.mock('../../api/units', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/units')>()),
  getUnits: vi.fn(),
}));

import { getMe } from '../../api/users';
import { getBatches } from '../../api/batches';
import { getIngredients } from '../../api/ingredients';
import { getUnits, type Unit } from '../../api/units';
import { TOSNA30CalculatorPage } from './TOSNA30CalculatorPage';
import { OGCalculatorPage } from './OGCalculatorPage';

// Liters is listed first so a "first unit" fallback would be caught.
const UNITS = [
  { id: 7, key: 'liters', name: 'Liters', abbreviation: 'L' },
  { id: 3, key: 'gallons', name: 'Gallons', abbreviation: 'gal' },
  { id: 9, key: 'grams', name: 'Grams', abbreviation: 'g' },
] as unknown as Unit[];

function renderAt(path: string, page: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>{page}</MemoryRouter>
    </QueryClientProvider>
  );
}

async function fillTosna(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Batch Volume'), '5');
  await user.type(screen.getByLabelText('Original Gravity (e.g., 1.100)'), '1.100');
}

const protectedCalls = () =>
  [getMe, getBatches, getIngredients].map((fn) => vi.mocked(fn).mock.calls.length);

describe('public calculators', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getUnits).mockResolvedValue(UNITS);
    currentUser = null;
  });

  it('clears cross-field errors as either gravity changes', async () => {
    const user = userEvent.setup();
    renderAt('/tools/abv-calculator', <ABVCalculatorPage />);
    const og = screen.getByLabelText(/Original Gravity/);
    await user.type(og, '1.100');
    await user.type(screen.getByLabelText(/Final Gravity/), '1.010');
    expect(screen.getByText(/11\.81%/)).toBeInTheDocument();
    expect(og).toHaveAttribute('aria-invalid', 'false');
    await user.clear(og);
    await user.type(og, '1.001');
    expect(screen.getByText(/Final gravity must/)).toBeInTheDocument();
    await user.clear(og);
    await user.type(og, '1,100');
    expect(screen.queryByText(/Final gravity must/)).not.toBeInTheDocument();
    expect(screen.getByText(/11\.81%/)).toBeInTheDocument();
  });

  it('accounts for every fermentation interval and clears a stale plan on edit', async () => {
    const user = userEvent.setup();
    renderAt('/tools/step-feed-calculator', <StepFeedCalculatorPage />);
    const volume = await screen.findByLabelText(/Starting Volume/);
    await waitFor(() => expect(volume).toBeEnabled());
    await user.type(volume, '5');
    await user.click(screen.getByRole('button', { name: 'Plan Step Feeds' }));
    expect(await screen.findByText(/14\.00%/)).toBeInTheDocument();
    await user.clear(volume);
    expect(screen.queryByText(/14\.00%/)).not.toBeInTheDocument();
    expect(protectedCalls()).toEqual([0, 0, 0]);
  });

  it('TOSNA works signed out, defaults to gallons and makes no account requests', async () => {
    const user = userEvent.setup();
    renderAt('/tools/tosna30-calculator', <TOSNA30CalculatorPage />);
    await fillTosna(user);
    await user.click(await screen.findByRole('button', { name: 'Calculate TOSNA 3.0' }));

    // 5 gal = 18.9 L, and Go-Ferm is 1 g per liter.
    expect(await screen.findByText('18.9 g')).toBeInTheDocument();
    const prompt = screen.getByRole('link', { name: /sign up to save schedules/i });
    expect(prompt).toHaveAttribute('href', '/signup?redirect=%2Ftools%2Ftosna30-calculator');
    expect(screen.queryByRole('button', { name: 'Add to Recipe' })).not.toBeInTheDocument();
    expect(protectedCalls()).toEqual([0, 0, 0]);
  });

  it('asks an unverified user to verify, without calling the API as them', async () => {
    currentUser = { uid: 'u1', emailVerified: false };
    const user = userEvent.setup();
    renderAt('/tools/tosna30-calculator', <TOSNA30CalculatorPage />);
    await fillTosna(user);
    await user.click(await screen.findByRole('button', { name: 'Calculate TOSNA 3.0' }));

    const prompt = await screen.findByRole('link', { name: /verify your email/i });
    expect(prompt).toHaveAttribute('href', '/verify-email?redirect=%2Ftools%2Ftosna30-calculator');
    expect(protectedCalls()).toEqual([0, 0, 0]);
  });

  it('waits for units before calculating, then uses gallons', async () => {
    let resolveUnits: (units: Unit[]) => void = () => {};
    vi.mocked(getUnits).mockReturnValue(
      new Promise((resolve) => {
        resolveUnits = resolve;
      })
    );
    const user = userEvent.setup();
    renderAt('/tools/tosna30-calculator', <TOSNA30CalculatorPage />);
    await fillTosna(user);

    const calculate = screen.getByRole('button', { name: 'Calculate TOSNA 3.0' });
    expect(calculate).toBeDisabled();

    resolveUnits(UNITS);
    await waitFor(() => expect(calculate).toBeEnabled());
    await user.click(calculate);
    expect(await screen.findByText('18.9 g')).toBeInTheDocument();
  });

  it('shows a retry message, not a sign-in redirect, when units fail to load', async () => {
    vi.mocked(getUnits).mockRejectedValueOnce(new Error('Failed to fetch units: 500'));
    const user = userEvent.setup();
    renderAt('/tools/tosna30-calculator', <TOSNA30CalculatorPage />);

    expect(await screen.findByText(/couldn't load volume units/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() =>
      expect(screen.queryByText(/couldn't load volume units/i)).not.toBeInTheDocument()
    );
    expect(getUnits).toHaveBeenCalledTimes(2);
  });

  it('holds OG amounts until the default units are known', async () => {
    let resolveUnits!: (units: Unit[]) => void;
    vi.mocked(getUnits).mockReturnValue(
      new Promise((resolve) => {
        resolveUnits = resolve;
      })
    );
    renderAt('/tools/og-calculator', <OGCalculatorPage />);

    expect(screen.getByLabelText(/honey weight \(/i)).toBeDisabled();
    expect(screen.getByLabelText(/water volume \(/i)).toBeDisabled();
    resolveUnits(UNITS);
    await waitFor(() => expect(screen.getByLabelText(/water volume \(gal\)/i)).toBeEnabled());
    expect(screen.getByLabelText(/honey weight \(lbs\)/i)).toBeEnabled();
  });

  it('treats a unit catalog with no volume units as a load failure', async () => {
    vi.mocked(getUnits).mockResolvedValueOnce([]);
    const user = userEvent.setup();
    renderAt('/tools/tosna30-calculator', <TOSNA30CalculatorPage />);

    expect(await screen.findByText(/couldn't load volume units/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() =>
      expect(screen.queryByText(/couldn't load volume units/i)).not.toBeInTheDocument()
    );
  });

  it('offers Add to Recipe to a verified user and loads batches only when the picker opens', async () => {
    currentUser = { uid: 'u1', emailVerified: true };
    const user = userEvent.setup();
    renderAt('/tools/tosna30-calculator', <TOSNA30CalculatorPage />);
    await waitFor(() => expect(getMe).toHaveBeenCalled());
    await fillTosna(user);
    await user.click(await screen.findByRole('button', { name: 'Calculate TOSNA 3.0' }));

    const add = await screen.findByRole('button', { name: 'Add to Recipe' });
    await waitFor(() => expect(add).toBeEnabled());
    expect(getBatches).not.toHaveBeenCalled();
    await user.click(add);
    await waitFor(() => expect(getBatches).toHaveBeenCalledTimes(1));
  });

  it('holds Add to Recipe until the ingredients it saves against have loaded', async () => {
    currentUser = { uid: 'u1', emailVerified: true };
    let resolveIngredients!: (value: []) => void;
    vi.mocked(getIngredients).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveIngredients = resolve;
      })
    );
    const user = userEvent.setup();
    renderAt('/tools/tosna30-calculator', <TOSNA30CalculatorPage />);
    await waitFor(() => expect(getMe).toHaveBeenCalled());
    await fillTosna(user);
    await user.click(await screen.findByRole('button', { name: 'Calculate TOSNA 3.0' }));

    const add = await screen.findByRole('button', { name: 'Add to Recipe' });
    expect(add).toBeDisabled();
    resolveIngredients([]);
    await waitFor(() => expect(add).toBeEnabled());
  });

  it('offers a retry, keeping the result, when the ingredients fail to load', async () => {
    currentUser = { uid: 'u1', emailVerified: true };
    vi.mocked(getIngredients).mockRejectedValueOnce(new Error('500'));
    const user = userEvent.setup();
    renderAt('/tools/tosna30-calculator', <TOSNA30CalculatorPage />);
    await waitFor(() => expect(getMe).toHaveBeenCalled());
    await fillTosna(user);
    await user.click(await screen.findByRole('button', { name: 'Calculate TOSNA 3.0' }));

    await user.click(await screen.findByRole('button', { name: /Couldn't load your ingredients/ }));
    expect(await screen.findByRole('button', { name: 'Add to Recipe' })).toBeEnabled();
    expect(screen.getByText('18.9 g')).toBeInTheDocument();
  });
});
