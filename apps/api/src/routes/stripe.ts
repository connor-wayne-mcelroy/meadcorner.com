import { logReference } from '../utils/logReference.js';
import { Hono } from 'hono';
import Stripe from 'stripe';
import type { Variables } from '../types.js';
import { userLimiter } from '../middleware/limiter.js';
import { withAuth } from '../middleware/withAuth.js';
import { generateMultipleTokens } from '../utils/tokens.js';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: '2025-08-27.basil',
}) : null;

const TAGS_PER_PACK = 20;

// Creates a tag pack for one purchase, at most once. The purchase id (Checkout
// Session or PaymentIntent) is claimed in the same transaction as the tag
// inserts: Stripe can redeliver an event, or deliver it twice at once, and the
// second delivery finds the claim and does nothing. Returns false when the
// purchase was already fulfilled.
export async function fulfillTagPack(purchaseId: string, userId: string): Promise<boolean> {
  const { db } = await import('../drizzleClient.js');
  const { tags, tagSets, stripeFulfillments } = await import('../db/schema.js');
  const { eq } = await import('drizzle-orm');

  const tokens = generateMultipleTokens(TAGS_PER_PACK, 32);

  return db.transaction(async (tx) => {
    const claimed = await tx
      .insert(stripeFulfillments)
      .values({ purchaseId })
      .onConflictDoNothing()
      .returning({ purchaseId: stripeFulfillments.purchaseId });
    if (claimed.length === 0) return false;

    const [newTagSet] = await tx
      .insert(tagSets)
      .values({ userId })
      .returning();

    await tx
      .insert(tags)
      .values(
        tokens.map((token: string) => ({
          userId,
          token,
          tagSetId: newTagSet.id
        }))
      );

    await tx
      .update(stripeFulfillments)
      .set({ tagSetId: newTagSet.id })
      .where(eq(stripeFulfillments.purchaseId, purchaseId));

    return true;
  });
}

const stripeRouter = new Hono<{ Variables: Variables }>()
  .post('/create-checkout-session', withAuth, userLimiter, (c) =>
    c.json({ error: 'Tags are now free. Update your app to create tags.' }, 410))
  .post('/webhook', async (c) => {
    if (!stripe || !STRIPE_WEBHOOK_SECRET) {
      throw new Error('Stripe webhook secret is not set');
    }

    const sig = c.req.header('stripe-signature');
    if (!sig) {
      return c.json({ error: 'Missing stripe-signature header' }, 400);
    }

    const payload = await c.req.text();
    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(payload, sig, STRIPE_WEBHOOK_SECRET);
    } catch {
      // A Stripe signature error can include the entire unverified request.
      console.warn('[Stripe] Webhook signature verification failed');
      return c.json({ error: 'Invalid signature' }, 400);
    }

    // Each purchase flow is fulfilled by exactly one event type. Checkout puts
    // userId on the Session (its PaymentIntent has none), and the in-app flow
    // puts it on the PaymentIntent. Events we don't fulfill are acknowledged
    // with 200, so Stripe stops retrying them.
    let purchase: { id: string; userId: string | undefined } | null = null;

    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      const session = event.data.object as Stripe.Checkout.Session;
      // A delayed payment method completes the session 'unpaid'; it is
      // fulfilled by async_payment_succeeded instead. 'no_payment_required'
      // (a 100% discount) is fulfilled straight away.
      if (session.payment_status === 'paid' || session.payment_status === 'no_payment_required') {
        purchase = { id: session.id, userId: session.metadata?.userId };
      }
    }

    if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object as Stripe.PaymentIntent;
      if (intent.metadata?.userId) {
        purchase = { id: intent.id, userId: intent.metadata.userId };
      }
    }

    if (purchase) {
      const ref = logReference('purchase', purchase.id);
      if (!purchase.userId) {
        console.error('[Stripe] Missing purchase user metadata', ref);
        return c.json({ received: true });
      }
      try {
        const created = await fulfillTagPack(purchase.id, purchase.userId);
        console.log(created ? '[Stripe] Tag pack fulfilled' : '[Stripe] Already fulfilled', ref);
      } catch {
        console.error('[Stripe] Tag fulfillment failed', ref);
        return c.json({ error: 'Failed to create tags' }, 500);
      }
    }

    return c.json({ received: true });
  })
  .post('/create-payment-intent', withAuth, userLimiter, (c) =>
    c.json({ error: 'Tags are now free. Update your app to create tags.' }, 410));

export type StripeType = typeof stripeRouter;
export default stripeRouter;
