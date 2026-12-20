import { trend } from './trend';
it('places observations by elapsed time, preserving both readings of a step feed', () => {
  const chart = trend(
    [
      { t: 10, v: 1.01 },
      { t: 0, v: 1.09 },
      { t: 1, v: 1.05 },
      { t: 1, v: 1.07 },
    ],
    350,
    3
  )!;
  expect(chart.ordered.map((p) => p.v)).toEqual([1.09, 1.05, 1.07, 1.01]);
  expect(chart.x(1) - chart.x(0)).toBeCloseTo((chart.x(10) - chart.x(0)) / 10);
});
it('keeps flat and coincident observations visible and ignores invalid timestamps', () => {
  const chart = trend(
    [
      { t: 1, v: 1 },
      { t: 1, v: 1 },
      { t: NaN, v: 3 },
    ],
    290,
    3
  )!;
  expect(chart.path).not.toMatch(/NaN|Infinity/);
  expect(chart.labels).toHaveLength(1);
  expect(chart.y(1)).toBe(82);
  expect(trend([], 350, 1)).toBeNull();
});
it('bounds label count even with hundreds of readings', () => {
  const points = Array.from({ length: 450 }, (_, i) => ({ t: i * 86400000, v: 1 + i / 10000 }));
  expect(trend(points, 280, 3)?.labels).toHaveLength(2);
  expect(trend(points, 370, 3)?.labels).toHaveLength(3);
});
