import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CALCULATORS, findCalculator } from './calculators';

describe('CALCULATORS', () => {
  it('matches the indexed URLs in public/sitemap.xml', () => {
    const xml = readFileSync(resolve(__dirname, '../../public/sitemap.xml'), 'utf8');
    const listed = [...xml.matchAll(/<loc>https:\/\/www\.journal\.example\.test([^<]*)<\/loc>/g)].map((m) => m[1]);
    const expected = ['/', '/tools', ...CALCULATORS.map((c) => c.path), '/signup'];
    expect(listed.sort()).toEqual(expected.sort());
  });

  it('has unique paths and search-length descriptions', () => {
    expect(new Set(CALCULATORS.map((c) => c.path)).size).toBe(CALCULATORS.length);
    for (const c of CALCULATORS) {
      expect(c.metaDescription.length).toBeLessThanOrEqual(160);
      expect(c.metaTitle.length).toBeLessThanOrEqual(65);
    }
  });

  it('finds a calculator with or without a trailing slash', () => {
    expect(findCalculator('/tools/abv-calculator')?.path).toBe('/tools/abv-calculator');
    expect(findCalculator('/tools/abv-calculator/')?.path).toBe('/tools/abv-calculator');
    expect(findCalculator('/Tools/ABV-Calculator')?.path).toBe('/tools/abv-calculator');
    expect(findCalculator('/tools/%61bv-calculator')?.path).toBe('/tools/abv-calculator');
    expect(findCalculator('/tools/%E0%A4%A')).toBeUndefined();
    expect(findCalculator('/tools/nope')).toBeUndefined();
  });
});
