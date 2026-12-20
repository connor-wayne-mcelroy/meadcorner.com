import type { ExportDownload } from '@/api/exports';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export type ExportKind = 'csv' | 'json';

const FILE_TYPES: Record<ExportKind, { mimeType: string; UTI: string }> = {
  csv: { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' },
  json: { mimeType: 'application/json', UTI: 'public.json' },
};

// File name with today's date. Characters that aren't allowed in file names
// become "_".
export function exportFilename(base: string, kind: ExportKind, date = new Date()): string {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-');
  const safe = base.replace(/[\u0000-\u001f\u007f/\\:*?"<>|]/g, '_').trim() || 'export';
  return `${safe} ${day}.${kind}`;
}

// Saves an export. On iOS and Android the response is downloaded straight to
// a file in the cache directory, then the share sheet opens so the user can
// save it to Files, AirDrop it or send it to a spreadsheet app. On the web,
// where expo-file-system can't create files, the browser downloads it. The
// bytes are kept as sent, including the CSV's UTF-8 byte order mark.
export async function saveExport(
  download: ExportDownload,
  filename: string,
  kind: ExportKind,
  dialogTitle: string,
): Promise<void> {
  if (Platform.OS === 'web') {
    saveBlob(await download.toBlob(), filename);
    return;
  }

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device.');
  }
  const directory = newExportDirectory();
  const file = new File(directory, filename);
  try {
    await download.toFile(file);
  } catch (err) {
    // Don't leave a partial download behind.
    try {
      directory.delete();
    } catch {
      // Cleanup is best effort; old directories are removed later anyway.
    }
    throw err;
  }
  await Sharing.shareAsync(file.uri, { ...FILE_TYPES[kind], dialogTitle });
}

// Each export gets its own directory under cache/exports, named
// "<created ms>-<random>", so two exports with the same file name (a second
// tap, two batches with one name) never write to the file the share sheet is
// still handing to another app. The file inside keeps its readable name.
// Directories older than a day are removed on the way; the OS may also clear
// the cache.
const EXPORT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function newExportDirectory(now = Date.now()): Directory {
  const root = new Directory(Paths.cache, 'exports');
  if (root.exists) {
    for (const entry of root.list()) {
      const created = Number(entry.name.split('-')[0]);
      if (entry instanceof Directory && created > 0 && now - created > EXPORT_MAX_AGE_MS) {
        try {
          entry.delete();
        } catch {
          // Cleanup is best effort.
        }
      }
    }
  }
  const directory = new Directory(root, `${now}-${Math.random().toString(36).slice(2, 10)}`);
  directory.create({ intermediates: true });
  return directory;
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Revoked on the next tick: some browsers start the download after click()
  // returns.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
