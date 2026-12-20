const REVENUECAT_API_BASE = 'https://api.revenuecat.com/v1';
const LOOKUP_TIMEOUT_MS = 5000;

/**
 * Deletes the user's RevenueCat customer record (purchase history and attributes), for
 * account deletion. A missing subscriber counts as done.
 */
export async function deleteRevenueCatSubscriber(userId: string): Promise<void> {
  const apiKey = process.env.REVENUECAT_API_KEY;
  if (!apiKey) throw new Error('REVENUECAT_API_KEY is not configured');
  const res = await fetch(`${REVENUECAT_API_BASE}/subscribers/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
    redirect: 'error',
    headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
  });
  await res.body?.cancel().catch(() => {});
  if (!res.ok && res.status !== 404) {
    throw new Error(`RevenueCat delete failed (${res.status})`);
  }
}
