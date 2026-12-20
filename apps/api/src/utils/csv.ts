// CSV writing for spreadsheet exports (RFC 4180): CRLF row endings, fields
// quoted when they contain a comma, quote, CR or LF, and quotes doubled. The
// document starts with a UTF-8 byte order mark so Excel reads non-ASCII text
// (accents, emoji) as UTF-8 instead of the system code page.

export type CsvValue = string | number | boolean | null | undefined;

export const CSV_BOM = '\uFEFF';
export const CSV_ROW_END = '\r\n';
const NEEDS_QUOTING = /[",\r\n]/;
// A text cell starting with one of these is evaluated as a formula by Excel,
// Sheets and LibreOffice. Prefixing a single quote keeps it as text (OWASP's
// CSV injection guidance). Numbers are written as numbers and never prefixed,
// so negative values stay numeric.
const FORMULA_TRIGGER = /^[=+\-@\t\r]/;

export function csvCell(value: CsvValue): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  if (typeof value === 'boolean') return value ? 'true' : 'false';

  const text = FORMULA_TRIGGER.test(value) ? `'${value}` : value;
  return NEEDS_QUOTING.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function csvRow(values: readonly CsvValue[]): string {
  return values.map(csvCell).join(',');
}

export function toCsv(header: readonly string[], rows: readonly (readonly CsvValue[])[]): string {
  const lines = [csvRow(header), ...rows.map(csvRow)];
  return CSV_BOM + lines.join(CSV_ROW_END) + CSV_ROW_END;
}

// Content-Disposition for a download whose name may contain non-ASCII text:
// an ASCII fallback in filename= and the exact name in filename*= (RFC 6266).
export function attachmentDisposition(filename: string): string {
  const safe = filename.replace(/[\u0000-\u001f\u007f/\\:*?"<>|]/g, '_').trim() || 'export';
  const ascii = safe.replace(/[^\x20-\x7e]/g, '_');
  const encoded = encodeURIComponent(safe).replace(/['()*]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}
