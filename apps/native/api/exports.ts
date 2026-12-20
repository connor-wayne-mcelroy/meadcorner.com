import { File } from 'expo-file-system';
import { authHeaders, batchesClient, ensureOk, handleAuthFailure, usersClient } from '@/api/honoClient';

// An export the app can save two ways: on iOS and Android it downloads straight
// into a file, so a large backup never sits in memory as a string; on the web,
// where expo-file-system can't write files, it comes back as a Blob.
export type ExportDownload = {
  toFile(destination: File): Promise<void>;
  toBlob(): Promise<Blob>;
};

// The CSV's local_time column is written in this zone.
function deviceTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

// downloadFileAsync rejects a non-2xx response with "Unable to download a
// file: response has status 404" (iOS) or "...status: 404" (Android).
function statusFromError(err: unknown): number | undefined {
  const match = /response has status:? (\d{3})/.exec(err instanceof Error ? err.message : String(err));
  return match ? Number(match[1]) : undefined;
}

async function downloadToFile(url: URL, destination: File, failure: string): Promise<void> {
  try {
    await File.downloadFileAsync(url.toString(), destination, { headers: await authHeaders(), idempotent: true });
  } catch (err) {
    const status = statusFromError(err);
    // No status: the connection failed, including the server resetting it
    // part way through a download.
    if (status === undefined) throw new Error(`${failure}: the download was interrupted. Please try again.`);
    handleAuthFailure(status);
    if (status === 429) throw new Error('Too many exports. Please try again later.');
    if (status === 503) throw new Error('Too many exports are running. Please try again in a minute.');
    throw new Error(`${failure}: ${status}`);
  }
}

// The body of an export is streamed. If the server fails part way it resets
// the connection, and reading the body rejects: that is a failed export, not
// a shorter file. (downloadFileAsync rejects the same way.)
async function readBlob(res: { blob(): Promise<Blob> }, failure: string): Promise<Blob> {
  try {
    return await res.blob();
  } catch {
    throw new Error(`${failure}: the download was interrupted. Please try again.`);
  }
}

export function batchJournalCsv(batchId: number): ExportDownload {
  const tz = deviceTimeZone();
  const args = { param: { id: String(batchId) }, query: tz ? { tz } : {} };
  const route = batchesClient[':id']['export.csv'];
  const failure = 'Failed to export batch';
  return {
    toFile: (destination) => downloadToFile(route.$url(args), destination, failure),
    toBlob: async () => {
      const res = await route.$get(args);
      await ensureOk(res, `${failure}: ${res.status}`);
      return readBlob(res, failure);
    },
  };
}

export function accountBackup(): ExportDownload {
  const route = usersClient.me['export.json'];
  const failure = 'Failed to export your data';
  return {
    toFile: (destination) => downloadToFile(route.$url(), destination, failure),
    toBlob: async () => {
      const res = await route.$get();
      await ensureOk(res, `${failure}: ${res.status}`);
      return readBlob(res, failure);
    },
  };
}
