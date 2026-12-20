import { Hono } from 'hono';
import { carbonationTypes } from '../db/schema.js';
import type { Variables } from '../types.js';
import { db } from '../drizzleClient.js';

const carbonationTypesRouter = new Hono<{ Variables: Variables }>()
  .get('/', async (c) => {
    const carbonationTypesList = await db
      .select()
      .from(carbonationTypes)
      .orderBy(carbonationTypes.name);

    return c.json(carbonationTypesList);
  });

export type CarbonationTypesType = typeof carbonationTypesRouter;
export default carbonationTypesRouter;
