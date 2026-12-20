type FermentationTrend = { sgReadings: readonly unknown[]; estABV?: number | null };
export function fermentationSummary(trends: FermentationTrend[]) {
  let totalReadings = 0,
    totalAbv = 0,
    count = 0;
  for (const trend of trends) {
    totalReadings += trend.sgReadings.length;
    if (trend.estABV != null && Number.isFinite(trend.estABV)) {
      totalAbv += trend.estABV;
      count++;
    }
  }
  return { totalReadings, avgABV: count ? totalAbv / count : null };
}

// API month keys are calendar periods, not UTC instants.
export function recentMonths<T extends { month: string }>(series: T[], limit = 6) {
  return series
    .filter((p) => /^\d{4}-(0[1-9]|1[0-2])$/.test(p.month))
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-limit)
    .map((p) => {
      const [year, month] = p.month.split('-').map(Number);
      return {
        ...p,
        label: new Date(year, month - 1, 1).toLocaleDateString('en-US', {
          month: 'short',
          year: '2-digit',
        }),
      };
    });
}
