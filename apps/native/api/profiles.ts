import type { InferResponseType } from 'hono/client';
import { ensureOk, publicClient, usersClient } from './honoClient';

export type PublicProfile = InferResponseType<
  (typeof publicClient.profiles)[':username']['$get'],
  200
>;

export async function getPublicProfile(username: string): Promise<PublicProfile> {
  const res = await publicClient.profiles[':username'].$get({
    param: { username },
  });
  await ensureOk(res, `Failed to fetch profile: ${res.status}`);
  return (await res.json()) as PublicProfile;
}

export async function checkUsernameAvailable(username: string): Promise<boolean> {
  const res = await usersClient.me['username-available'].$get({
    query: { username },
  });
  await ensureOk(res, `Failed to check username: ${res.status}`);
  const body = (await res.json()) as { available: boolean };
  return body.available;
}
