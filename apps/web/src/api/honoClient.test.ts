import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/auth', () => ({ getAuth: () => ({ currentUser: null }) }));

const { ApiError, ensureOk, tagsClient } = await import('./honoClient');

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const forbiddenBody = { success: false, code: 'EMAIL_UNVERIFIED', error: 'Email not verified' };

describe('ensureOk', () => {
  it('throws an ApiError carrying the status, code and message', async () => {
    const err = await ensureOk(json(403, forbiddenBody), 'fallback').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 403, code: 'EMAIL_UNVERIFIED', message: forbiddenBody.error });
  });

  it('keeps the fallback when the body is unreadable', async () => {
    const err = await ensureOk(new Response('oops', { status: 500 }), 'Failed: 500').catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 500, code: undefined, message: 'Failed: 500' });
  });
});

describe('authed fetch on a 403', () => {
  const assign = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('location', { pathname: '/tags', search: '', assign });
    assign.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends an auth 403 to sign-in', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(403, { error: 'Email not verified' })));
    await tagsClient.create.$post({ json: {} });
    expect(assign).toHaveBeenCalledWith('/signin?redirect=%2Ftags');
  });
});
