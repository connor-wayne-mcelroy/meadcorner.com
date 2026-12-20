import { batchesClient, ensureOk, usersClient } from './honoClient';

// The CSV's local_time column is written in this zone.
function browserTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

// The body of an export is streamed. If the server fails part way it resets
// the connection, and reading the body rejects: that is a failed export, not
// a shorter file.
export async function readExportBody(res: { blob(): Promise<Blob> }, failure: string): Promise<Blob> {
  try {
    return await res.blob();
  } catch {
    throw new Error(`${failure}: the download was interrupted. Please try again.`);
  }
}

export async function getBatchJournalCsv(batchId: number): Promise<Blob> {
  const tz = browserTimeZone();
  const res = await batchesClient[':id']['export.csv'].$get({
    param: { id: String(batchId) },
    query: tz ? { tz } : {},
  });
  await ensureOk(res, `Failed to export batch: ${res.status}`);
  return readExportBody(res, 'Failed to export batch');
}

export async function getAccountExport(): Promise<Blob> {
  const res = await usersClient.me['export.json'].$get();
  await ensureOk(res, `Failed to export your data: ${res.status}`);
  return readExportBody(res, 'Failed to export your data');
}

// The API's Content-Disposition isn't readable cross-origin, so names are
// built here. Characters that aren't allowed in file names become "_".
export function exportFilename(base: string, extension: string, date = new Date()): string {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-');
  // eslint-disable-next-line no-control-regex
  const safe = base.replace(/[\u0000-\u001f\u007f/\\:*?"<>|]/g, '_').trim() || 'export';
  return `${safe} ${day}.${extension}`;
}

export function saveBlob(blob: Blob, filename: string): void {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Some browsers resolve the URL after click() returns, so revoking it in the
  // same tick can lose the download. Give the browser time to start it.
  setTimeout(() => window.URL.revokeObjectURL(url), 60_000);
}
