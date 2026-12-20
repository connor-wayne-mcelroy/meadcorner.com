import { describe, expect, it } from 'vitest';
import { redirectQuery, safeRedirect } from './safeRedirect';

describe('safeRedirect', () => {
  it.each([
    ['/tools/abv-calculator', '/tools/abv-calculator'],
    ['/share/batch/12?from=link#notes', '/share/batch/12?from=link#notes'],
    ['/', '/'],
  ])('keeps the in-app path %s', (input, expected) => {
    expect(safeRedirect(input)).toBe(expected);
  });

  it.each([
    [null],
    [''],
    ['tools'],
    ['//evil.example/phish'],
    ['/\\evil.example'],
    ['https://evil.example/'],
    ['javascript:alert(1)'],
    ['/signin'],
    ['/signup/'],
    ['/verify-email?redirect=/x'],
    ['/auth'],
    ['/reset-password'],
  ])('falls back to / for %s', (input) => {
    expect(safeRedirect(input)).toBe('/');
  });
});

describe('redirectQuery', () => {
  it('encodes an in-app destination', () => {
    expect(redirectQuery('/tools/tosna30-calculator')).toBe('?redirect=%2Ftools%2Ftosna30-calculator');
  });

  it('is empty for the home page or an unsafe value', () => {
    expect(redirectQuery('/')).toBe('');
    expect(redirectQuery('//evil.example')).toBe('');
  });
});

describe('safeRedirect router-style matching', () => {
  it.each(['/SIGNUP', '/SignIn/', '/%73ignup', '/Verify-Email?x=1'])('rejects auth path %s', (value) => {
    expect(safeRedirect(value)).toBe('/');
  });
});
