import { Hono } from 'hono';
import type { Variables } from '../types.js';
const promoRouter = new Hono<{ Variables: Variables }>()
  .post('/redeem', (c) => c.json({ error: 'All features are now free. No code is needed.' }, 410));

export type PromoType = typeof promoRouter;
export default promoRouter;
