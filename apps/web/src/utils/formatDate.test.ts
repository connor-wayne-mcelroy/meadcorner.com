import { describe, it, expect } from 'vitest';
import { formatDate } from './formatDate';

const dateString = '2020-01-01T00:00:00.000Z';
const date = new Date(dateString);

describe('formatDate', () => {
  it('formats a string date', () => {
    expect(formatDate(dateString)).toBe(date.toLocaleDateString());
  });

  it('formats a Date object', () => {
    expect(formatDate(date)).toBe(date.toLocaleDateString());
  });
});
