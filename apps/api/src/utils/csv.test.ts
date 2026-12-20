import { describe, expect, it } from 'vitest';
import { attachmentDisposition, csvCell, csvRow, toCsv } from './csv.js';

// A minimal RFC 4180 reader, to check that what we write reads back intact.
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\r' && text[i + 1] === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; }
    else field += ch;
  }
  if (field !== '' || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}

describe('csvCell', () => {
  it('leaves plain text alone', () => {
    expect(csvCell('Traditional mead')).toBe('Traditional mead');
  });

  it('quotes commas, quotes, CR and LF, doubling quotes', () => {
    expect(csvCell('honey, water')).toBe('"honey, water"');
    expect(csvCell('the "good" honey')).toBe('"the ""good"" honey"');
    expect(csvCell('line one\nline two')).toBe('"line one\nline two"');
    expect(csvCell('line one\r\nline two')).toBe('"line one\r\nline two"');
    expect(csvCell('"')).toBe('""""');
  });

  it('keeps leading and trailing spaces', () => {
    expect(csvCell('  padded  ')).toBe('  padded  ');
  });

  it('writes unicode unchanged', () => {
    expect(csvCell('Miód pitny 🍯 — Ünïcødé')).toBe('Miód pitny 🍯 — Ünïcødé');
  });

  it('writes empty cells for null and undefined, and numbers as numbers', () => {
    expect(csvCell(null)).toBe('');
    expect(csvCell(undefined)).toBe('');
    expect(csvCell(1.05)).toBe('1.05');
    expect(csvCell(-0.002)).toBe('-0.002');
    expect(csvCell(0)).toBe('0');
    expect(csvCell(Number.NaN)).toBe('');
    expect(csvCell(true)).toBe('true');
  });

  it('defuses text that a spreadsheet would run as a formula', () => {
    expect(csvCell('=HYPERLINK("http://x","y")')).toBe(`"'=HYPERLINK(""http://x"",""y"")"`);
    expect(csvCell('+1+1')).toBe("'+1+1");
    expect(csvCell('-2+3')).toBe("'-2+3");
    expect(csvCell('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(csvCell('\tTabbed')).toBe("'\tTabbed");
    expect(csvCell('a = b')).toBe('a = b');
  });
});

describe('toCsv', () => {
  it('starts with a BOM, ends rows with CRLF and reads back intact', () => {
    const awkward = ['a,b', 'say "hi"', 'multi\nline', 'Miód 🍯', '', '  x  '];
    const csv = toCsv(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'], [awkward, [1, null, 2.5, undefined, 'plain', -1]]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv.endsWith('\r\n')).toBe(true);
    expect(parseCsv(csv.slice(1))).toEqual([
      ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
      awkward,
      ['1', '', '2.5', '', 'plain', '-1'],
    ]);
  });

  it('writes a header-only file when there are no rows', () => {
    expect(toCsv(['a', 'b'], [])).toBe('\uFEFFa,b\r\n');
  });

  it('joins a row with commas', () => {
    expect(csvRow(['a', 1, null])).toBe('a,1,');
  });
});

describe('attachmentDisposition', () => {
  it('gives an ASCII fallback and the exact UTF-8 name', () => {
    expect(attachmentDisposition('Miód 🍯 journal.csv')).toBe(
      `attachment; filename="Mi_d __ journal.csv"; filename*=UTF-8''Mi%C3%B3d%20%F0%9F%8D%AF%20journal.csv`,
    );
  });

  it('strips characters that would break the header or a path', () => {
    const header = attachmentDisposition('a"b/c\\d\r\ne.csv');
    expect(header).toContain('filename="a_b_c_d__e.csv"');
    expect(header).not.toMatch(/[\r\n]/);
  });

  it("percent-encodes characters encodeURIComponent leaves alone", () => {
    expect(attachmentDisposition("Bob's (best).csv")).toContain("filename*=UTF-8''Bob%27s%20%28best%29.csv");
  });
});
