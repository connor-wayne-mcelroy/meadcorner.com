import { ensureOk, batchesClient, publicClient } from './honoClient';

export interface CommentAuthor {
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
}

export interface BatchComment {
  id: string;
  content: string;
  createdAt: string;
  author: CommentAuthor | null;
  viewerCanDelete: boolean;
}

export interface CommentsCursor {
  before: string;
  beforeId: string;
}

export interface CommentsPage {
  items: BatchComment[];
  nextCursor: CommentsCursor | null;
}

export class UsernameRequiredError extends Error {
  constructor() {
    super('Set up your username before posting a comment.');
    this.name = 'UsernameRequiredError';
  }
}

export class CommentRateLimitError extends Error {
  constructor() {
    super('You are posting too many comments. Try again later.');
    this.name = 'CommentRateLimitError';
  }
}

export async function listComments(
  batchId: number,
  cursor?: CommentsCursor,
  signedIn = true
): Promise<CommentsPage> {
  const param = { batchId: String(batchId) };
  const query = cursor ? { before: cursor.before, beforeId: cursor.beforeId } : {};
  const res = signedIn
    ? await batchesClient[':batchId'].comments.$get({ param, query })
    : await publicClient.batches[':id'].comments.$get({ param: { id: String(batchId) }, query });
  await ensureOk(res, `Failed to load comments: ${res.status}`);
  return (await res.json()) as unknown as CommentsPage;
}

export async function createComment(batchId: number, content: string): Promise<BatchComment> {
  const res = await batchesClient[':batchId'].comments.$post({
    param: { batchId: String(batchId) },
    json: { content },
  });
  if (res.status === 409) {
    throw new UsernameRequiredError();
  }
  if (res.status === 429) {
    throw new CommentRateLimitError();
  }
  await ensureOk(res, `Failed to post comment: ${res.status}`);
  return (await res.json()) as unknown as BatchComment;
}

export async function deleteComment(batchId: number, commentId: string): Promise<void> {
  const res = await batchesClient[':batchId'].comments[':commentId'].$delete({
    param: { batchId: String(batchId), commentId },
  });
  await ensureOk(res, `Failed to delete comment: ${res.status}`);
}
