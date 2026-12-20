import { currentProblem, formatGravityChange, problemMessage } from './hydrometers';

describe('currentProblem', () => {
  const reason = 'Gravity 1.4219 is outside 0.980–1.200; is the hydrometer floating in liquid?';

  it('reports a rejection when nothing has been saved since', () => {
    expect(currentProblem({ lastReadingAt: null, lastRejectionAt: '2026-10-18T10:00:00Z', lastRejectionReason: reason })).toBe(reason);
  });

  it('ignores a rejection superseded by a newer saved reading', () => {
    expect(currentProblem({
      lastReadingAt: '2026-10-18T11:00:00Z', lastRejectionAt: '2026-10-18T10:00:00Z', lastRejectionReason: reason,
    })).toBeNull();
  });

  it('reports a rejection newer than the last saved reading', () => {
    expect(currentProblem({
      lastReadingAt: '2026-10-18T09:00:00Z', lastRejectionAt: '2026-10-18T10:00:00Z', lastRejectionReason: reason,
    })).toBe(reason);
  });

  it('returns null with no rejection', () => {
    expect(currentProblem({ lastReadingAt: null, lastRejectionAt: null, lastRejectionReason: null })).toBeNull();
  });
});

describe('formatGravityChange', () => {
  it('formats sign and span', () => {
    const latest = '2026-10-18T12:00:00.000Z';
    expect(formatGravityChange({ specificGravity: -0.004, since: '2026-10-17T12:00:00.000Z' }, latest)).toBe('−0.004 over a day');
    expect(formatGravityChange({ specificGravity: 0.002, since: '2026-10-18T09:00:00.000Z' }, latest)).toBe('+0.002 over 3 hours');
    expect(formatGravityChange({ specificGravity: -0.0002, since: '2026-10-18T09:00:00.000Z' }, latest)).toBe('±0.000 over 3 hours');
    expect(formatGravityChange({ specificGravity: 0.0004, since: '2026-10-18T09:00:00.000Z' }, latest)).toBe('±0.000 over 3 hours');
    expect(formatGravityChange({ specificGravity: -0.0005, since: '2026-10-18T09:00:00.000Z' }, latest)).toBe('−0.001 over 3 hours');
    expect(formatGravityChange({ specificGravity: -0.0015, since: '2026-10-18T09:00:00.000Z' }, latest)).toBe('−0.002 over 3 hours');
  });
});

describe('problemMessage', () => {
  it('says when the rejected reading arrived', () => {
    const at = new Date(Date.now() - 2 * 3_600_000).toISOString();
    expect(problemMessage({ lastReadingAt: null, lastRejectionAt: at, lastRejectionReason: 'Too high' }))
      .toBe('A reading 2 hours ago wasn’t saved: Too high');
  });

  it('tolerates an API that omits rejection fields', () => {
    expect(problemMessage({ lastReadingAt: '2026-10-18T09:00:00Z' })).toBeNull();
  });
});
