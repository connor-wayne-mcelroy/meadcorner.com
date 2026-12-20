import { cToF, fToC } from './measurements';
export { cToF, fToC };

type TemperatureUnit = 'F' | 'C';

export function convertTemp(value: number, from: TemperatureUnit, to: TemperatureUnit): number {
  if (from === to) return value;
  return from === 'F' ? fToC(value) : cToF(value);
}
