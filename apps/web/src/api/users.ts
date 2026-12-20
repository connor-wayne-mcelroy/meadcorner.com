import type { InferRequestType, InferResponseType } from 'hono/client';
import { ensureOk, usersClient } from './honoClient';

export type Me = InferResponseType<typeof usersClient.me.$get, 200>;
export type UpdateMe = InferRequestType<typeof usersClient.me.$patch>['json'];

export const deleteUser = async (): Promise<void> => {
  const res = await usersClient.me.$delete();
  await ensureOk(res, `Failed to delete user: ${res.status}`);
};

export const getMe = async (): Promise<Me> => {
  const res = await usersClient.me.$get();
  await ensureOk(res, `Failed to fetch me: ${res.status}`);
  return (await res.json()) as Me;
};

export const updateMe = async (updateData: UpdateMe): Promise<Me> => {
  const res = await usersClient.me.$patch({ json: updateData });
  await ensureOk(res, `Failed to update me: ${res.status}`);
  return (await res.json()) as Me;
};
