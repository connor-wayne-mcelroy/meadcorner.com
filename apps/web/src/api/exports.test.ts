import { describe, it, expect, vi } from 'vitest';

// honoClient reads Firebase and env at import; exportFilename needs neither.
vi.mock('./honoClient', () => ({ batchesClient: {}, usersClient: {}, ensureOk: vi.fn() }));

const { exportFilename, readExportBody } = await import('./exports');

describe('readExportBody', () => {
  it('returns the body', async () => {
    const blob = new Blob(['a,b']);
    await expect(readExportBody({ blob: async () => blob }, 'Failed')).resolves.toBe(blob);
  });

  it('treats a body cut off part way as a failed export', async () => {
    const res = { blob: () => Promise.reject(new TypeError('terminated')) };
    await expect(readExportBody(res, 'Failed to export batch')).rejects.toThrow(
      'Failed to export batch: the download was interrupted',
    );
  });
});

describe('exportFilename', () => {
  const date = new Date(2026, 2, 7);

  it('appends the local date and extension', () => {
    expect(exportFilename('Orange Blossom journal', 'csv', date)).toBe('Orange Blossom journal 2026-03-07.csv');
  });

  it('keeps unicode and replaces characters file systems reject', () => {
    expect(exportFilename('Miód: "the/best" 🍯?', 'csv', date)).toBe('Miód_ _the_best_ 🍯_ 2026-03-07.csv');
  });

  it('falls back to a generic name', () => {
    expect(exportFilename('   ', 'json', date)).toBe('export 2026-03-07.json');
  });
});
