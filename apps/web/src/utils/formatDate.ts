export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return 'Unknown date';
  
  const d = typeof date === 'string' ? new Date(date) : date;
  
  // Check if the date is valid
  if (isNaN(d.getTime())) {
    return 'Invalid date';
  }
  
  return d.toLocaleDateString();
}

