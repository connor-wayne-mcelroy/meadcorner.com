// Parse the entire value. parseFloat("1,095") silently returns 1.
export function decimal(text: string): number {
  const normalized = text.trim().replace(',', '.');
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized) ? Number(normalized) : NaN;
}
