import { Platform } from 'react-native';
import { exportFilename, saveExport } from './exportFile';

const mockFile = { uri: 'file:///cache/exports/1/out.csv' };
// cache/exports holds one directory per export; tests set its entries.
const mockExportEntries: { name: string; delete: jest.Mock }[] = [];
jest.mock('expo-file-system', () => {
  class Directory {
    name: string;
    create = jest.fn();
    delete = jest.fn();
    constructor(parent: unknown, name: string) {
      this.name = name;
    }
    get exists() {
      return this.name === 'exports' && mockExportEntries.length > 0;
    }
    list() {
      return mockExportEntries;
    }
  }
  return {
    Paths: { cache: 'cache' },
    Directory,
    File: jest.fn().mockImplementation(() => mockFile),
  };
});
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => {}),
}));

function fakeDownload() {
  return {
    toFile: jest.fn(async () => {}),
    toBlob: jest.fn(async () => new Blob(['a,b'])),
  };
}

describe('exportFilename', () => {
  const date = new Date(2026, 2, 7);

  it('appends the local date and extension', () => {
    expect(exportFilename('Orange Blossom journal', 'csv', date)).toBe('Orange Blossom journal 2026-03-07.csv');
  });

  it('replaces characters file systems reject and keeps unicode', () => {
    expect(exportFilename('Miód: "a/b" 🍯?', 'json', date)).toBe('Miód_ _a_b_ 🍯_ 2026-03-07.json');
  });
});

describe('saveExport', () => {
  const originalOS = Platform.OS;
  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    jest.clearAllMocks();
  });

  it('downloads to a cache file and opens the share sheet with its type', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const Sharing = jest.requireMock('expo-sharing');
    const { File } = jest.requireMock('expo-file-system');
    const download = fakeDownload();

    await saveExport(download, 'out.csv', 'csv', 'Export');

    const [directory, name] = File.mock.calls[0];
    expect(name).toBe('out.csv');
    expect(directory.name).toMatch(/^\d+-[a-z0-9]+$/);
    expect(directory.create).toHaveBeenCalledWith({ intermediates: true });
    expect(download.toFile).toHaveBeenCalledWith(mockFile);
    expect(download.toBlob).not.toHaveBeenCalled();
    expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///cache/exports/1/out.csv', {
      mimeType: 'text/csv',
      UTI: 'public.comma-separated-values-text',
      dialogTitle: 'Export',
    });
  });

  it('uses a new directory for every export and clears ones older than a day', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const { File, Directory } = jest.requireMock('expo-file-system');
    const stale = new Directory('exports', `${Date.now() - 2 * 24 * 3600 * 1000}-old`);
    const recent = new Directory('exports', `${Date.now() - 60 * 1000}-new`);
    mockExportEntries.push(stale, recent);
    try {
      await saveExport(fakeDownload(), 'same.csv', 'csv', 'Export');
      await saveExport(fakeDownload(), 'same.csv', 'csv', 'Export');
    } finally {
      mockExportEntries.length = 0;
    }
    const [first, second] = File.mock.calls.map(([dir]: [{ name: string }]) => dir.name);
    expect(first).not.toBe(second);
    expect(stale.delete).toHaveBeenCalled();
    expect(recent.delete).not.toHaveBeenCalled();
  });

  it("doesn't share when the download fails, and removes what it wrote", async () => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    const Sharing = jest.requireMock('expo-sharing');
    const { File } = jest.requireMock('expo-file-system');
    const download = fakeDownload();
    download.toFile.mockRejectedValueOnce(new Error('Failed to export batch: the download was interrupted'));

    await expect(saveExport(download, 'out.csv', 'csv', 'Export')).rejects.toThrow('the download was interrupted');
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
    const [directory] = File.mock.calls[0];
    expect(directory.delete).toHaveBeenCalled();
  });

  it('fails clearly when sharing is unavailable', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const Sharing = jest.requireMock('expo-sharing');
    Sharing.isAvailableAsync.mockResolvedValueOnce(false);
    await expect(saveExport(fakeDownload(), 'out.json', 'json', 'Export')).rejects.toThrow('Sharing is not available');
  });

  it('downloads a Blob through the browser on the web, without the file system', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const Sharing = jest.requireMock('expo-sharing');
    const { File } = jest.requireMock('expo-file-system');
    const download = fakeDownload();

    const link = { href: '', download: '', click: jest.fn() };
    const createElement = jest.fn(() => link);
    const appendChild = jest.fn();
    const removeChild = jest.fn();
    const g = globalThis as unknown as Record<string, unknown>;
    const originalDocument = g.document;
    g.document = { createElement, body: { appendChild, removeChild } };
    const createObjectURL = jest.fn(() => 'blob:export');
    const revokeObjectURL = jest.fn();
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
    jest.useFakeTimers();

    try {
      await saveExport(download, 'meadcorner-export 2026-03-07.json', 'json', 'Export');
      jest.runAllTimers();

      expect(download.toBlob).toHaveBeenCalled();
      expect(download.toFile).not.toHaveBeenCalled();
      expect(File).not.toHaveBeenCalled();
      expect(Sharing.shareAsync).not.toHaveBeenCalled();
      expect(createElement).toHaveBeenCalledWith('a');
      expect(link).toMatchObject({ href: 'blob:export', download: 'meadcorner-export 2026-03-07.json' });
      expect(link.click).toHaveBeenCalled();
      expect(removeChild).toHaveBeenCalledWith(link);
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:export');
    } finally {
      jest.useRealTimers();
      g.document = originalDocument;
      URL.createObjectURL = originalCreate;
      URL.revokeObjectURL = originalRevoke;
    }
  });
});
