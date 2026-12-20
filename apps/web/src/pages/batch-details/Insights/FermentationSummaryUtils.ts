export function formatSG(sg: number | null): string {
  if (sg === null) return '--';
  return sg.toString();
}

export function formatPercentage(value: number | null): string {
  if (value === null) return '--';
  return `${value.toFixed(1)}%`;
}

export function formatABV(value: number | null): string {
  if (value === null) return '--';
  return `${value.toFixed(2)}%`;
}

export function formatDays(days: number | null): string {
  if (days === null) return '--';
  return `${days} days`;
}

export function getStatusColor(status: string): 'default' | 'primary' | 'success' | 'warning' {
  switch (status) {
    case 'No readings':
      return 'default';
    case 'Fermenting':
      return 'primary';
    case 'Fermentation Complete':
      return 'success';
    default:
      return 'default';
  }
}
