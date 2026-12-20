import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { and, asc, eq, lte } from 'drizzle-orm';
import { db } from '../drizzleClient.js';
import { meadBatches, reminders } from '../db/schema.js';
import type { Variables } from '../types.js';
import { upcomingRemindersQuerySchema } from '../schemas/reminders.js';

// Per-batch reminder CRUD lives under /api/batches/:batchId/reminders
// (routes/batches/reminders.ts). This router is the cross-batch view.
const UPCOMING_LIMIT = 100;

const remindersRouter = new Hono<{ Variables: Variables }>()
  // Open reminders across the caller's batches that are overdue or due within
  // `days` days, soonest first.
  .get('/upcoming', zValidator('query', upcomingRemindersQuerySchema), async (c) => {
    const user = c.get('user');
    const { days } = c.req.valid('query');
    const now = new Date();
    const until = new Date(now.getTime() + days * 86_400_000);

    const rows = await db.select({
      id: reminders.id,
      batchId: reminders.batchId,
      batchName: meadBatches.name,
      message: reminders.message,
      remindDate: reminders.remindDate,
    })
      .from(reminders)
      .innerJoin(meadBatches, eq(reminders.batchId, meadBatches.id))
      .where(and(
        eq(meadBatches.userId, user.id),
        eq(reminders.isComplete, false),
        lte(reminders.remindDate, until),
      ))
      .orderBy(asc(reminders.remindDate), asc(reminders.id))
      .limit(UPCOMING_LIMIT);

    return c.json(rows.map((r) => ({ ...r, isOverdue: r.remindDate < now })));
  });

export type RemindersType = typeof remindersRouter;
export default remindersRouter;
