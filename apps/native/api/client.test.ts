import { router } from 'expo-router';
import './client';

type Config = { headers: Record<string, string> };
let mockRequest: (config: Config) => Promise<Config>;
let mockFailure: (error: unknown) => Promise<never>;
const mockAuth = {
  currentUser: { getIdToken: async () => 'token' },
  signOut: jest.fn(async () => {}),
};

jest.mock('@/firebaseConfig', () => ({
  get auth() {
    return mockAuth;
  },
}));
jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('axios', () => ({
  create: () => ({
    interceptors: {
      request: {
        use: (handler: typeof mockRequest) => {
          mockRequest = handler;
        },
      },
      response: {
        use: (_: unknown, failure: typeof mockFailure) => {
          mockFailure = failure;
        },
      },
    },
  }),
}));

beforeEach(() => jest.clearAllMocks());

it('ignores a late auth failure after an account switch', async () => {
  const config = await mockRequest({ headers: {} });
  mockAuth.currentUser = { getIdToken: async () => 'new token' };
  await expect(mockFailure({ config, response: { status: 401 } })).rejects.toThrow();
  expect(mockAuth.signOut).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
});
it('ends the session for a current unauthorized request', async () => {
  const config = await mockRequest({ headers: {} });
  await expect(mockFailure({ config, response: { status: 401 } })).rejects.toThrow();
  expect(mockAuth.signOut).toHaveBeenCalledTimes(1);
  expect(router.replace).toHaveBeenCalledWith('/sign-in');
});
it('redirects a forbidden request without signing out', async () => {
  const config = await mockRequest({ headers: {} });
  await expect(
    mockFailure({ config, response: { status: 403, data: { error: 'Email not verified' } } })
  ).rejects.toThrow();
  expect(mockAuth.signOut).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/sign-in');
});
