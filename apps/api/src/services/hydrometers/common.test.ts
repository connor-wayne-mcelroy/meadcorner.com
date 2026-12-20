import { describe, expect, it } from 'vitest';
import { hydrometerStatus } from './common.js';

const now = new Date('2026-10-18T12:00:00Z');
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000);

describe('hydrometerStatus', () => {
  it('waits until the first saved reading', () => {
    expect(hydrometerStatus(null, hoursAgo(1), now)).toBe('waiting');
  });

  it('reports while saved readings are recent', () => {
    expect(hydrometerStatus(hoursAgo(2), null, now)).toBe('reporting');
  });

  it('goes offline when nothing has arrived for over 12 hours', () => {
    expect(hydrometerStatus(hoursAgo(13), null, now)).toBe('offline');
    expect(hydrometerStatus(hoursAgo(20), hoursAgo(14), now)).toBe('offline');
  });

  it('counts a recent rejected reading as contact', () => {
    expect(hydrometerStatus(hoursAgo(15), hoursAgo(2), now)).toBe('reporting');
  });
});
