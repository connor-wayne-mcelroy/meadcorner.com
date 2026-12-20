import { afterEach, expect, it, vi } from 'vitest';
import { sendLikeNotification, sendCommentNotification } from './email.js';

const send = vi.hoisted(() => vi.fn());
vi.mock('resend', () => ({ Resend: class { emails = { send }; } }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  send.mockReset();
});

it('reports both provider refusals and transport failures without mail or recipient data', async () => {
  vi.stubEnv('RESEND_API_KEY', 'placeholder');
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const args = { to: 'private@example.test', recipeName: 'private recipe', recipeId: 1 };
  send.mockResolvedValueOnce({ error: { message: args.to } }).mockRejectedValueOnce(new Error(args.recipeName));
  await sendLikeNotification(args);
  await sendCommentNotification({ ...args, commenterLabel: 'private name', commentExcerpt: 'private text' });
  expect(send).toHaveBeenCalledTimes(2);
  expect(log.mock.calls).toEqual([
    ['[email] Failed to send like notification'],
    ['[email] Failed to send comment notification'],
  ]);
});
