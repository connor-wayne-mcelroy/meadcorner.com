import { accountBackup, batchJournalCsv } from './exports';

jest.mock('expo-file-system', () => ({
  File: { downloadFileAsync: jest.fn(async () => ({})) },
}));

const mockHandleAuthFailure = jest.fn();
const mockGet = jest.fn();
jest.mock('@/api/honoClient', () => ({
  authHeaders: async () => ({ Authorization: 'Bearer token-1' }),
  handleAuthFailure: (status: number) => mockHandleAuthFailure(status),
  ensureOk: async (res: { ok: boolean }, fallback: string) => {
    if (!res.ok) throw new Error(fallback);
  },
  batchesClient: {
    ':id': {
      'export.csv': {
        $url: ({ param, query }: { param: { id: string }; query: { tz?: string } }) =>
          new URL(`https://api.test/api/batches/${param.id}/export.csv${query.tz ? `?tz=${query.tz}` : ''}`),
        $get: (...args: unknown[]) => mockGet(...args),
      },
    },
  },
  usersClient: {
    me: {
      'export.json': {
        $url: () => new URL('https://api.test/api/users/me/export.json'),
        $get: (...args: unknown[]) => mockGet(...args),
      },
    },
  },
}));

const destination = { uri: 'file:///cache/out' } as never;

describe('export downloads', () => {
  const { File } = jest.requireMock('expo-file-system');

  afterEach(() => jest.clearAllMocks());

  it('downloads the backup straight to the file with the auth header', async () => {
    await accountBackup().toFile(destination);
    expect(File.downloadFileAsync).toHaveBeenCalledWith('https://api.test/api/users/me/export.json', destination, {
      headers: { Authorization: 'Bearer token-1' },
      idempotent: true,
    });
  });

  it("asks for the batch CSV in the device's time zone", async () => {
    await batchJournalCsv(7).toFile(destination);
    const [url] = File.downloadFileAsync.mock.calls[0];
    expect(url).toMatch(/^https:\/\/api\.test\/api\/batches\/7\/export\.csv/);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) expect(url).toContain(`tz=${tz}`);
  });

  it('turns HTTP failures into readable errors and signs out on 401', async () => {
    File.downloadFileAsync.mockRejectedValueOnce(new Error('Unable to download a file: response has status: 404'));
    await expect(batchJournalCsv(7).toFile(destination)).rejects.toThrow('Failed to export batch: 404');

    File.downloadFileAsync.mockRejectedValueOnce(new Error('Unable to download a file: response has status 429'));
    await expect(accountBackup().toFile(destination)).rejects.toThrow('Too many exports');

    File.downloadFileAsync.mockRejectedValueOnce(new Error('Unable to download a file: response has status 503'));
    await expect(accountBackup().toFile(destination)).rejects.toThrow('Please try again in a minute');

    File.downloadFileAsync.mockRejectedValueOnce(new Error('Unable to download a file: response has status 401'));
    await expect(accountBackup().toFile(destination)).rejects.toThrow('Failed to export your data: 401');
    expect(mockHandleAuthFailure).toHaveBeenCalledWith(401);

    File.downloadFileAsync.mockRejectedValueOnce(new Error('Unable to download a file: The Internet connection appears to be offline.'));
    await expect(accountBackup().toFile(destination)).rejects.toThrow('Failed to export your data: the download was interrupted');
  });

  it('fetches a Blob for the web', async () => {
    const blob = new Blob(['{}']);
    mockGet.mockResolvedValueOnce({ ok: true, status: 200, blob: async () => blob });
    await expect(accountBackup().toBlob()).resolves.toBe(blob);

    mockGet.mockResolvedValueOnce({ ok: false, status: 404 });
    await expect(batchJournalCsv(7).toBlob()).rejects.toThrow('Failed to export batch: 404');

    // The server reset the connection part way through the body.
    mockGet.mockResolvedValueOnce({ ok: true, status: 200, blob: () => Promise.reject(new TypeError('Network request failed')) });
    await expect(accountBackup().toBlob()).rejects.toThrow('Failed to export your data: the download was interrupted');
  });
});
