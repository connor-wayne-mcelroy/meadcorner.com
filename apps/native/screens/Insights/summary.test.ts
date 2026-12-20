import { fermentationSummary, recentMonths } from './summary';

it('includes zero estimates while ignoring missing values', () => {
  const trends = [0, 10, undefined].map((estABV, batchId) => ({
    estABV,
    batchId,
    name: 'Test',
    startDate: '2026-01-01',
    sgReadings: [{ date: '2026-01-01', sg: 1.1 }],
  }));
  expect(fermentationSummary(trends)).toEqual({ totalReadings: 3, avgABV: 5 });
  expect(fermentationSummary(trends.slice(2)).avgABV).toBeNull();
});

it('keeps the latest six calendar months in chronological order across years', () => {
  const data = [
    '2026-01',
    '2025-12',
    '2025-11',
    '2025-10',
    '2025-09',
    '2025-08',
    '2025-07',
    '2026-13',
  ].map((month) => ({ month }));
  expect(recentMonths(data).map((r) => r.label)).toEqual([
    'Aug 25',
    'Sep 25',
    'Oct 25',
    'Nov 25',
    'Dec 25',
    'Jan 26',
  ]);
});
