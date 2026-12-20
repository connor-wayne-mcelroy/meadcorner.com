import { createHash } from 'node:crypto';

// Only for high-entropy provider IDs. These references are still sensitive.
// An operator can match a known ID without recording it in the application logs.
export function logReference(scope: 'cleanup' | 'purchase', id: string): string {
  if (typeof id !== 'string' || !id) return 'unavailable';
  return createHash('sha256').update(scope + ':' + id).digest('hex').slice(0, 32);
}
