import { describe, expect, it } from 'vitest';
import { testDatabaseUrl } from './testDatabase.js';

describe('disposable database guard', () => {
  it('disables DB tests when no URL is supplied', () => {
    expect(testDatabaseUrl(undefined)).toBe('');
  });
  it.each(['localhost', '127.0.0.1', '[::1]'])('accepts disposable databases on %s', host => {
    const url = 'postgresql://test:local@' + host + ':5432/mead_corner_test';
    expect(testDatabaseUrl(url)).toBe(url);
  });
  it.each([
    'db.example.test/mead_test', '127.0.0.1/production', 'localhost/mead_test?host=remote',
    'localhost/mead_test?database=prod', 'localhost/mead_test#suffix', 'localhost@remote/mead_test',
    'localhost/../prod_test', 'localhost/mead_test/extra', '127.0.0.1.example.test/mead_test',
  ])('rejects %s', target => {
    expect(() => testDatabaseUrl('postgres://' + target)).toThrow(/disposable/);
  });
});
