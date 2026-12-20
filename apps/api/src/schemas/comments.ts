import { z } from 'zod';

export const createCommentSchema = z.object({
  content: z.string().trim().min(1).max(2000),
});

// Cursor is the (createdAt, id) of the last item from the previous page.
// Both fields are required together to make pagination stable when multiple
// comments share the same createdAt — a timestamp-only cursor would skip
// ties on the page boundary.
export const listCommentsQuerySchema = z
  .object({
    before: z.string().datetime().optional(),
    beforeId: z.string().uuid().optional(),
  })
  .refine(
    (q) => (q.before === undefined) === (q.beforeId === undefined),
    { message: 'before and beforeId must be provided together' }
  );
