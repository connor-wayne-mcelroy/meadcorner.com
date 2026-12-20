import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONNECT_ID_KEY, ConnectPage } from './index';

const auth = vi.hoisted(() => ({
  value: { currentUser: null as null | { emailVerified: boolean }, loading: false },
}));
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => auth.value }));
vi.mock('../../api/connect', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/connect')>()),
  completeAiAppConnection: vi.fn(),
}));

import { ConnectError, completeAiAppConnection } from '../../api/connect';

function SignInSpy() {
  const location = useLocation();
  return <div data-testid="signin">{location.search}</div>;
}

function LocationSpy() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname + location.search}</div>;
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/connect" element={<><ConnectPage /><LocationSpy /></>} />
        <Route path="/signin" element={<SignInSpy />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ConnectPage', () => {
  const replace = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    delete (window as { __meadcornerConnectId?: string }).__meadcornerConnectId;
    vi.stubGlobal('location', { ...window.location, replace });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('completes the connection once and follows AuthKit', async () => {
    auth.value = { currentUser: { emailVerified: true }, loading: false };
    vi.mocked(completeAiAppConnection).mockResolvedValue('https://auth.example.test/consent');

    renderAt('/connect?external_auth_id=ext_123');
    expect(completeAiAppConnection).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('https://auth.example.test/consent'));
    expect(completeAiAppConnection).toHaveBeenCalledTimes(1);
    expect(completeAiAppConnection).toHaveBeenCalledWith('ext_123');
  });

  it('takes the id out of the address bar straight away', async () => {
    auth.value = { currentUser: { emailVerified: false }, loading: false };

    renderAt('/connect?external_auth_id=ext_123');

    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/connect'));
  });

  it('sends a signed-out user to sign in without the id in any URL, and finishes when they return', async () => {
    auth.value = { currentUser: null, loading: false };

    const first = renderAt('/connect?external_auth_id=ext_123');

    expect(screen.getByTestId('signin').textContent).toBe(`?redirect=${encodeURIComponent('/connect')}`);
    expect(completeAiAppConnection).not.toHaveBeenCalled();
    first.unmount();

    auth.value = { currentUser: { emailVerified: true }, loading: false };
    vi.mocked(completeAiAppConnection).mockResolvedValue('https://auth.example.test/consent');
    renderAt('/connect');
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));

    await waitFor(() => expect(completeAiAppConnection).toHaveBeenCalledWith('ext_123'));
    expect(sessionStorage.getItem(CONNECT_ID_KEY)).toBeNull();
  });

  it('waits for the user to confirm, and cancelling spends nothing', () => {
    auth.value = { currentUser: { emailVerified: true }, loading: false };

    renderAt('/connect?external_auth_id=ext_123');

    expect(screen.getByText(/connect an ai app to your account/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(completeAiAppConnection).not.toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith('/');
    expect(sessionStorage.getItem(CONNECT_ID_KEY)).toBeNull();
  });

  it('asks for a verified email before connecting', () => {
    auth.value = { currentUser: { emailVerified: false }, loading: false };

    renderAt('/connect?external_auth_id=ext_123');

    expect(screen.getByText(/verify your email first/i)).toBeTruthy();
    expect(completeAiAppConnection).not.toHaveBeenCalled();
  });

  it('shows why connecting failed', async () => {
    auth.value = { currentUser: { emailVerified: true }, loading: false };
    vi.mocked(completeAiAppConnection).mockRejectedValue(new Error('This connection request has expired.'));

    renderAt('/connect?external_auth_id=ext_123');
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));

    expect(await screen.findByText('This connection request has expired.')).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it('keeps the id for a retry when the sign-in service is down', async () => {
    auth.value = { currentUser: { emailVerified: true }, loading: false };
    vi.mocked(completeAiAppConnection).mockRejectedValue(new ConnectError('The sign-in service is busy.', true));

    renderAt('/connect?external_auth_id=ext_123');
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));

    const retry = await screen.findByRole('button', { name: /try again/i });
    expect(sessionStorage.getItem(CONNECT_ID_KEY)).toBe('ext_123');

    // Retries in place with the id it holds (a reload would lose it without storage).
    vi.mocked(completeAiAppConnection).mockResolvedValue('https://auth.example.test/consent');
    fireEvent.click(retry);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('https://auth.example.test/consent'));
    expect(completeAiAppConnection).toHaveBeenCalledTimes(2);
  });

  it('still connects when the browser blocks sessionStorage', async () => {
    auth.value = { currentUser: { emailVerified: true }, loading: false };
    (window as { __meadcornerConnectId?: string }).__meadcornerConnectId = 'ext_456';
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.mocked(completeAiAppConnection).mockResolvedValue('https://auth.example.test/consent');

    renderAt('/connect');
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));

    await waitFor(() => expect(completeAiAppConnection).toHaveBeenCalledWith('ext_456'));
    vi.restoreAllMocks();
  });

  it('explains the page when opened without an id', () => {
    auth.value = { currentUser: { emailVerified: true }, loading: false };

    renderAt('/connect');

    expect(screen.getByText(/nothing to connect/i)).toBeTruthy();
    expect(completeAiAppConnection).not.toHaveBeenCalled();
  });
});
