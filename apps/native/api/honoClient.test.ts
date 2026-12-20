import { ApiError, ensureOk, tagsClient } from './honoClient';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({ router: { replace: (...args: unknown[]) => mockReplace(...args) } }));
jest.mock('@/firebaseConfig', () => ({ auth: { currentUser: null } }));

const forbiddenBody = { success: false, code: 'EMAIL_UNVERIFIED', error: 'Email not verified' };

// Just enough of a fetch Response for honoClient.
const fakeResponse = (status: number, body: unknown) => {
  const make = (): any => ({
    ok: status >= 200 && status < 300,
    status,
    headers: new Map([['content-type', 'application/json']]),
    json: async () => (typeof body === 'string' ? JSON.parse(body) : body),
    clone: () => make(),
  });
  return make();
};

describe('ensureOk', () => {
  it('throws an ApiError carrying the status, code and message', async () => {
    const err = await ensureOk(fakeResponse(403, forbiddenBody), 'fallback').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 403, code: 'EMAIL_UNVERIFIED', message: forbiddenBody.error });
  });


  it('keeps the fallback when the body is unreadable', async () => {
    const err = await ensureOk(fakeResponse(500, '<html>'), 'Failed: 500').catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 500, message: 'Failed: 500' });
  });
});

describe('authed fetch on a 403', () => {
  const realFetch = global.fetch;
  afterEach(() => {
    global.fetch = realFetch;
    mockReplace.mockReset();
  });

  it('sends an auth 403 to sign-in', async () => {
    global.fetch = jest.fn(async () => fakeResponse(403, { error: 'Email not verified' })) as never;
    await tagsClient.create.$post({ json: {} });
    expect(mockReplace).toHaveBeenCalledWith('/sign-in');
  });
});
