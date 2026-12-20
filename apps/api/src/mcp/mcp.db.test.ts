import { randomBytes } from 'crypto';
import { Hono } from 'hono';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair, type KeyLike } from 'jose';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// The MCP connector end to end against a real database: a signed AuthKit-style token
// through the OAuth door, the MCP handler, and the tools' in-process calls into the REST
// routes. Runs against a throwaway Postgres named by TEST_DATABASE_URL and is skipped
// when it is unset (see services/hydrometers/hydrometers.db.test.ts for the local setup).
// Every test truncates the tables it uses, so never point this at real data.

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const describeDb = TEST_DATABASE_URL ? describe : describe.skip;

if (TEST_DATABASE_URL) {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.HYDROMETER_TOKEN_KEY ??= randomBytes(32).toString('hex');
  process.env.STRIPE_SECRET_KEY ??= 'offline_fixture';
}

// The door re-reads the Firebase record on every request; these stand in for it.
const firebaseUsers = new Map<string, { disabled: boolean; emailVerified: boolean; email: string; tokensValidAfterTime?: string }>();
vi.mock('../firebaseAdmin.js', () => ({
  admin: {
    auth: () => ({
      verifyIdToken: async () => {
        throw new Error('not in tests');
      },
      getUser: async (uid: string) => {
        const user = firebaseUsers.get(uid);
        if (!user) throw Object.assign(new Error('no user'), { code: 'auth/user-not-found' });
        return { uid, ...user };
      },
    }),
  },
}));

const CONFIG = {
  resourceUrl: new URL('https://mcp.example.test/mcp'),
  issuer: 'https://auth.example.test',
  uidClaim: 'firebase_uid',
};

type Modules = {
  db: typeof import('../drizzleClient.js')['db'];
  pool: typeof import('../drizzleClient.js')['pool'];
  schema: typeof import('../db/schema.js');
  orm: typeof import('drizzle-orm');
  app: typeof import('../app.js')['app'];
  door: Hono;
};

let m: Modules;
let signingKey: KeyLike;

describeDb('MCP connector (database)', () => {
  beforeAll(async () => {
    const client = await import('../drizzleClient.js');
    const { migrate } = await import('drizzle-orm/node-postgres/migrator');
    await migrate(client.db, { migrationsFolder: 'drizzle' });

    const pair = await generateKeyPair('RS256');
    signingKey = pair.privateKey;
    const jwks = createLocalJWKSet({ keys: [{ ...(await exportJWK(pair.publicKey)), kid: 'k1', alg: 'RS256' }] });

    const { app } = await import('../app.js');
    const { makeTokenVerifier, registerMcpOAuthRoute } = await import('./oauth.js');
    const { makeMcpRequestHandler } = await import('./server.js');
    // The real door, user lookup and handler; only the JWKS and AuthKit metadata are local.
    const door = new Hono();
    registerMcpOAuthRoute(door, CONFIG, makeMcpRequestHandler(app), {
      verifier: makeTokenVerifier(CONFIG, jwks),
      authServerMetadata: async () => ({ issuer: CONFIG.issuer }) as never,
    });

    m = {
      db: client.db,
      pool: client.pool,
      schema: await import('../db/schema.js'),
      orm: await import('drizzle-orm'),
      app,
      door,
    };
  });

  afterEach(async () => {
    // Log writes are never awaited by a call; let them land before the next TRUNCATE.
    const { settleMcpToolCallLog } = await import('./toolCallLog.js');
    await settleMcpToolCallLog();
  });

  afterAll(async () => {
    await m?.pool.end();
  });

  beforeEach(async () => {
    const { sql } = m.orm;
    await m.db.execute(
      sql`TRUNCATE users, mead_batches, units, ingredient_categories, ingredients, carbonation_types, mcp_tool_calls RESTART IDENTITY CASCADE`
    );
    await m.db.insert(m.schema.units).values([
      { name: 'Gallons', abbreviation: 'gal', key: 'gallons' },
      { name: 'Liters', abbreviation: 'L', key: 'liters' },
      { name: 'Pounds', abbreviation: 'lb', key: 'pounds' },
    ]);
    const [category] = await m.db.insert(m.schema.ingredientCategories).values({ name: 'Honey' }).returning();
    await m.db.insert(m.schema.ingredients).values({ name: 'Orange Blossom Honey', categoryId: category.id });
    firebaseUsers.clear();
    firebaseUsers.set('uid-a', { disabled: false, emailVerified: true, email: 'a@example.test' });
    firebaseUsers.set('uid-b', { disabled: false, emailVerified: true, email: 'b@example.test' });
  });

  // --- helpers ---

  function bearer(uid: string, sid = "consent-1", iat = Math.floor(Date.now() / 1000)) {
    return new SignJWT({ sid, iat, firebase_uid: uid, client_id: 'https://claude.ai/oauth/mcp-oauth-client-metadata' })
      .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
      .setIssuer(CONFIG.issuer)
      .setAudience(CONFIG.resourceUrl.href)
      .setExpirationTime('10m')
      .sign(signingKey);
  }

  let nextId = 1;
  async function rpc(uid: string, method: string, params: Record<string, unknown> = {}) {
    const res = await m.door.request(CONFIG.resourceUrl.href, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${await bearer(uid)}`,
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'mcp-protocol-version': '2025-06-18',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: nextId++, method, params }),
    });
    const text = await res.text();
    expect(res.status, text).toBe(200);
    // A response is plain JSON or one SSE event carrying it.
    const json = res.headers.get('content-type')?.includes('text/event-stream')
      ? text.split('\n').find(line => line.startsWith('data:'))!.slice(5)
      : text;
    const message = JSON.parse(json) as { result?: any; error?: { message: string } };
    if (message.error) throw new Error(`JSON-RPC error: ${message.error.message}`);
    return message.result;
  }

  async function call(uid: string, name: string, args: Record<string, unknown> = {}) {
    const result = (await rpc(uid, 'tools/call', { name, arguments: args })) as {
      content: { type: string; text: string }[];
      isError?: boolean;
    };
    const text = result.content[0].text;
    return { isError: result.isError === true, text, data: result.isError ? undefined : JSON.parse(text) };
  }

  async function settledLog() {
    // The log is written after the call answers and never awaited.
    const { settleMcpToolCallLog } = await import('./toolCallLog.js');
    await settleMcpToolCallLog();
    return m.db.select().from(m.schema.mcpToolCalls).orderBy(m.schema.mcpToolCalls.id);
  }

  // --- tests ---

  it('lists every tool with an object input schema', async () => {
    const { tools } = (await rpc('uid-a', 'tools/list')) as { tools: { name: string; inputSchema: { type: string }; annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean } }[] };
    const names = tools.map(t => t.name).sort();
    expect(names).toEqual(
      [
        'add_batch_ingredient', 'add_note', 'add_tasting_note', 'create_batch', 'create_ingredient', 'delete_batch_entry',
        'duplicate_batch', 'get_account', 'get_batch', 'get_insights', 'get_reference_data', 'list_batches',
        'list_hydrometers', 'list_ingredients', 'log_gravity_reading', 'log_nutrient_addition', 'log_ph_reading',
        'log_step_feed', 'log_temperature_reading', 'record_bottling', 'update_batch', 'update_profile',
      ].sort()
    );
    for (const tool of tools) expect(tool.inputSchema.type, tool.name).toBe('object');
    expect(tools.find(t => t.name === 'get_batch')!.annotations?.readOnlyHint).toBe(true);
    expect(tools.find(t => t.name === 'delete_batch_entry')!.annotations?.destructiveHint).toBe(true);
  });

  it('creates the users row on first sight and reports the account', async () => {
    const { data } = await call('uid-a', 'get_account');
    expect(data.account).toMatchObject({ email: 'a@example.test', preferredVolumeUnit: 'gallons' });
    expect(data.howToUse).toContain('list_batches');
  });

  it('runs a batch from brew day to final gravity', async () => {
    const created = await call('uid-a', 'create_batch', {
      name: 'Traditional',
      volume: 19,
      volumeUnit: 'liters',
      startDate: '2026-11-01',
    });
    expect(created.isError, created.text).toBe(false);
    const id = created.data.created.id as number;

    const listed = await call('uid-a', 'list_batches', { status: 'active' });
    expect(listed.data.batches).toEqual([
      expect.objectContaining({ id, name: 'Traditional', startDate: '2026-11-01T12:00:00.000Z', volume: 19, unit: 'liters' }),
    ]);

    expect((await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.1, date: '2026-11-01' })).isError).toBe(false);
    expect((await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.0, date: '2026-11-20', isFinal: true })).isError).toBe(false);
    const note = await call('uid-a', 'add_note', { batchId: id, content: 'Degassed', date: '2026-11-03' });
    expect(note.isError, note.text).toBe(false);

    const ingredients = await call('uid-a', 'list_ingredients', { search: 'orange' });
    const reference = await call('uid-a', 'get_reference_data');
    const pounds = reference.data.units.find((u: { abbreviation: string }) => u.abbreviation === 'lb');
    const added = await call('uid-a', 'add_batch_ingredient', {
      batchId: id,
      ingredientId: ingredients.data.ingredients[0].id,
      amount: 3,
      unitId: pounds.id,
    });
    expect(added.isError, added.text).toBe(false);

    const batch = await call('uid-a', 'get_batch', { batchId: id });
    expect(batch.isError, batch.text).toBe(false);
    expect(batch.data.batch).toMatchObject({ name: 'Traditional', volume: 19, unit: 'liters' });
    expect(batch.data.readings).toHaveLength(2);
    expect(batch.data.notes).toEqual([expect.objectContaining({ content: 'Degassed' })]);
    expect(batch.data.ingredients).toEqual([expect.objectContaining({ ingredientName: 'Orange Blossom Honey', amount: 3 })]);
    expect(batch.data.stats.abv).toBeCloseTo(13.1, 0);

    const noteId = batch.data.notes[0].id as number;
    const deleted = await call('uid-a', 'delete_batch_entry', { batchId: id, kind: 'note', entryId: noteId });
    expect(deleted.isError, deleted.text).toBe(false);
    const after = await call('uid-a', 'get_batch', { batchId: id, sections: ['notes'] });
    expect(after.data.notes).toEqual([]);
    expect(after.data.readings).toBeUndefined();

    const completed = await call('uid-a', 'update_batch', { batchId: id, fermentationCompleted: true, fermentationCompletedAt: '2026-11-20' });
    expect(completed.data.updated.fermentationCompleted).toBe(true);
    expect((await call('uid-a', 'list_batches', { status: 'active' })).data.batches).toEqual([]);
  });

  it("never reaches another user's batch", async () => {
    const own = await call('uid-b', 'create_batch', { name: 'Not yours', volume: 1, volumeUnit: 'gallons' });
    const id = own.data.created.id as number;

    const read = await call('uid-a', 'get_batch', { batchId: id });
    expect(read.isError).toBe(true);
    expect(read.text).toMatch(/not found/i);

    const write = await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.05 });
    expect(write.isError).toBe(true);

    const del = await call('uid-a', 'delete_batch_entry', { batchId: id, kind: 'reading', entryId: 1 });
    expect(del.isError).toBe(true);

    expect((await call('uid-a', 'list_batches')).data.batches).toEqual([]);
  });

  it("never writes a tasting note to another user's batch", async () => {
    const theirs = await call('uid-b', 'create_batch', { name: 'Not yours', volume: 1, volumeUnit: 'gallons' });
    const res = await call('uid-a', 'add_tasting_note', { batchId: theirs.data.created.id, rating: 1 });
    expect(res.isError).toBe(true);
    expect(await m.db.select().from(m.schema.tastingNotes)).toEqual([]);
  });

  it('deletes an entry only from the batch named', async () => {
    const first = (await call('uid-a', 'create_batch', { name: 'First', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    const second = (await call('uid-a', 'create_batch', { name: 'Second', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    const tasting = await call('uid-a', 'add_tasting_note', { batchId: first, rating: 4 });
    const feed = await call('uid-a', 'log_step_feed', { batchId: first, preFeedingSg: 1.02, postFeedingSg: 1.04 });

    for (const [kind, entryId] of [['tastingNote', tasting.data.added.id], ['stepFeed', feed.data.logged.id]] as const) {
      const wrong = await call('uid-a', 'delete_batch_entry', { batchId: second, kind, entryId });
      expect(wrong.isError, kind).toBe(true);
    }
    const kept = await call('uid-a', 'get_batch', { batchId: first, sections: ['tastingNotes', 'stepFeeds'] });
    expect(kept.data.tastingNotes).toHaveLength(1);
    expect(kept.data.stepFeeds).toHaveLength(1);
  });

  it("refuses another account's private ingredient", async () => {
    await call('uid-b', 'get_account'); // creates uid-b's users row
    const [category] = await m.db.select().from(m.schema.ingredientCategories);
    const [secret] = await m.db
      .insert(m.schema.ingredients)
      .values({ name: 'Secret Blend', categoryId: category.id, userId: 'uid-b' })
      .returning();
    const batch = (await call('uid-a', 'create_batch', { name: 'Mine', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    const [pounds] = await m.db.select().from(m.schema.units);

    const ingredient = await call('uid-a', 'add_batch_ingredient', { batchId: batch, ingredientId: secret.id, amount: 1, unitId: pounds.id });
    expect(ingredient.isError).toBe(true);
    const nutrient = await call('uid-a', 'log_nutrient_addition', { batchId: batch, ingredientId: secret.id, amount: 1, unitId: pounds.id });
    expect(nutrient.isError).toBe(true);
    expect(JSON.stringify((await call('uid-a', 'get_batch', { batchId: batch })).data)).not.toContain('Secret Blend');
  });

  it('copies recipe instructions when duplicating', async () => {
    const id = (await call('uid-a', 'create_batch', { name: 'Original', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    await call('uid-a', 'update_batch', { batchId: id, recipeInstructions: 'Pitch at 68F.' });
    const copy = await call('uid-a', 'duplicate_batch', { batchId: id, name: 'Copy' });
    const read = await call('uid-a', 'get_batch', { batchId: copy.data.created.id, sections: ['notes'] });
    expect(read.data.batch.recipeInstructions).toBe('Pitch at 68F.');
  });

  it('refuses an impossible date instead of logging another day', async () => {
    const id = (await call('uid-a', 'create_batch', { name: 'Dates', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    const res = await call('uid-a', 'add_note', { batchId: id, content: 'x', date: '2026-02-30' });
    expect(res.isError).toBe(true);
    expect(res.text).toMatch(/YYYY-MM-DD/);
  });

  it('does not bring back a deleted account on an outstanding token', async () => {
    await call('uid-a', 'get_account'); // caches the Firebase record and creates the row
    const { eq } = m.orm;
    await m.db.delete(m.schema.users).where(eq(m.schema.users.id, 'uid-a'));
    firebaseUsers.delete('uid-a');

    const res = await m.door.request(CONFIG.resourceUrl.href, {
      method: 'POST',
      headers: { authorization: `Bearer ${await bearer('uid-a')}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    expect(res.status).toBe(403);
    expect(await m.db.select().from(m.schema.users).where(eq(m.schema.users.id, 'uid-a'))).toEqual([]);
  });

  it('weighs a step feed logged in liters the same as its volume in gallons', async () => {
    const { eq } = m.orm;
    const [liters] = await m.db.select().from(m.schema.units).where(eq(m.schema.units.key, 'liters'));
    const [gallons] = await m.db.select().from(m.schema.units).where(eq(m.schema.units.key, 'gallons'));
    const abvAfterFeed = async (volumeAdded: number, volumeAddedUnit: string) => {
      const id = (await call('uid-a', 'create_batch', { name: `Fed ${volumeAddedUnit}`, volume: 1, volumeUnit: 'gallons' })).data.created.id;
      await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.1, date: '2026-01-01' });
      await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.04, date: '2026-01-10' });
      await call('uid-a', 'log_step_feed', { batchId: id, preFeedingSg: 1.04, postFeedingSg: 1.06, date: '2026-01-11', volumeAdded, volumeAddedUnit });
      await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.01, date: '2026-01-30', isFinal: true });
      return (await call('uid-a', 'get_batch', { batchId: id, sections: ['stats'] })).data.stats.abv as number;
    };
    expect([liters.key, gallons.key]).toEqual(['liters', 'gallons']);
    const inGallons = await abvAfterFeed(0.5, 'gallons');
    const inLiters = await abvAfterFeed(0.5 * 3.78541, 'liters');
    expect(inLiters).toBeCloseTo(inGallons, 2);
    expect(await abvAfterFeed(0.5, 'liters')).not.toBeCloseTo(inGallons, 1);
  });

  it('completes the batch on a final reading, as the apps do', async () => {
    const id = (await call('uid-a', 'create_batch', { name: 'Finishing', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.1, date: '2026-01-01' });
    const final = await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.0, date: '2026-02-01', isFinal: true });
    expect(final.data.batchComplete).toBe(true);
    const read = await call('uid-a', 'get_batch', { batchId: id, sections: ['notes'] });
    expect(read.data.batch.fermentationCompleted).toBe(true);
    expect(read.data.batch.fermentationCompletedAt).toMatch(/^2026-02-01/);
    const active = await call('uid-a', 'list_batches', { status: 'active' });
    expect(JSON.stringify(active.data)).not.toContain('Finishing');
  });

  it('deleting the final reading undoes the completion it set, and a second final is explained', async () => {
    const id = (await call('uid-a', 'create_batch', { name: 'Oops', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    const final = await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.0, date: '2026-02-01', isFinal: true });
    const second = await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 0.998, date: '2026-02-05', isFinal: true });
    expect(second.isError).toBe(true);
    expect(second.text).toMatch(/already has a final reading/);

    await call('uid-a', 'delete_batch_entry', { batchId: id, kind: 'reading', entryId: final.data.logged.id });
    const read = await call('uid-a', 'get_batch', { batchId: id, sections: ['notes'] });
    expect(read.data.batch.fermentationCompleted).toBe(false);

    // Completed by hand first: a final reading keeps that date, and deleting it leaves the batch complete.
    await call('uid-a', 'update_batch', { batchId: id, fermentationCompleted: true, fermentationCompletedAt: '2026-03-01' });
    const late = await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.0, date: '2026-02-20', isFinal: true });
    expect(late.isError, late.text).toBe(false);
    expect((await call('uid-a', 'get_batch', { batchId: id, sections: ['notes'] })).data.batch.fermentationCompletedAt).toMatch(/^2026-03-01/);
    await call('uid-a', 'delete_batch_entry', { batchId: id, kind: 'reading', entryId: late.data.logged.id });
    const after = (await call('uid-a', 'get_batch', { batchId: id, sections: ['notes'] })).data.batch;
    expect(after.fermentationCompleted).toBe(true);
    expect(after.fermentationCompletedAt).toMatch(/^2026-03-01/);

    // Same calendar date as the hand completion: still not this reading's to undo.
    const sameDay = await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.0, date: '2026-03-01', isFinal: true });
    expect(sameDay.isError, sameDay.text).toBe(false);
    await call('uid-a', 'delete_batch_entry', { batchId: id, kind: 'reading', entryId: sameDay.data.logged.id });
    const kept = (await call('uid-a', 'get_batch', { batchId: id, sections: ['notes'] })).data.batch;
    expect(kept.fermentationCompleted).toBe(true);
    expect(kept.fermentationCompletedAt).toMatch(/^2026-03-01/);
  });

  it('forgets a completion once its reading is no longer final', async () => {
    const id = (await call('uid-a', 'create_batch', { name: 'Superseded', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    const first = await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.0, date: '2026-04-01', isFinal: true });
    // The apps unmark it, then a replacement final reading is logged on the completed batch.
    const { inProcessEnv } = await import('./inProcess.js');
    const userA = (await m.db.query.users.findFirst({ where: (u, { eq }) => eq(u.id, 'uid-a') }))!;
    const unmark = await m.app.request(`/api/batches/${id}/readings/${first.data.logged.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isFinal: false }),
    }, inProcessEnv(userA));
    expect(unmark.status).toBe(200);
    const second = await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 0.998, date: '2026-04-05', isFinal: true });
    expect(second.isError, second.text).toBe(false);
    await call('uid-a', 'delete_batch_entry', { batchId: id, kind: 'reading', entryId: first.data.logged.id });
    expect((await call('uid-a', 'get_batch', { batchId: id, sections: ['notes'] })).data.batch.fermentationCompleted).toBe(true);
  });

  it('moves the completion with a redated final reading, and refuses a second final on edit', async () => {
    const { inProcessEnv } = await import('./inProcess.js');
    const put = (batchId: number, readingId: number, json: object) => m.app.request(`/api/batches/${batchId}/readings/${readingId}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json),
    }, inProcessEnv(userA));
    const id = (await call('uid-a', 'create_batch', { name: 'Redated', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    const userA = (await m.db.query.users.findFirst({ where: (u, { eq }) => eq(u.id, 'uid-a') }))!;
    const other = await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.01, date: '2026-05-01' });
    const final = await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.0, date: '2026-05-03', isFinal: true });
    expect((await put(id, final.data.logged.id, { date: '2026-05-04T12:00:00.000Z' })).status).toBe(200);
    expect((await call('uid-a', 'get_batch', { batchId: id, sections: [] })).data.batch.fermentationCompletedAt).toMatch(/^2026-05-04/);
    expect((await put(id, other.data.logged.id, { isFinal: true })).status).toBe(409);
    await call('uid-a', 'delete_batch_entry', { batchId: id, kind: 'reading', entryId: final.data.logged.id });
    expect((await call('uid-a', 'get_batch', { batchId: id, sections: [] })).data.batch.fermentationCompleted).toBe(false);
  });

  it('forgets a completion once the batch is reopened', async () => {
    const id = (await call('uid-a', 'create_batch', { name: 'Reopened', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    const final = await call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: 1.0, date: '2026-05-01', isFinal: true });
    await call('uid-a', 'update_batch', { batchId: id, fermentationCompleted: false });
    await call('uid-a', 'update_batch', { batchId: id, fermentationCompleted: true, fermentationCompletedAt: '2026-05-01' });
    await call('uid-a', 'delete_batch_entry', { batchId: id, kind: 'reading', entryId: final.data.logged.id });
    expect((await call('uid-a', 'get_batch', { batchId: id, sections: [] })).data.batch.fermentationCompleted).toBe(true);
  });

  it('returns only the details for an empty section list', async () => {
    const id = (await call('uid-a', 'create_batch', { name: 'Bare', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    await call('uid-a', 'add_note', { batchId: id, content: 'hello' });
    const res = await call('uid-a', 'get_batch', { batchId: id, sections: [] });
    expect(res.data.batch.name).toBe('Bare');
    expect(Object.keys(res.data).sort()).toEqual(['batch']);
  });

  it('explains a final reading that loses a race to another', async () => {
    const id = (await call('uid-a', 'create_batch', { name: 'Race', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    const results = await Promise.all([0.996, 0.997, 0.998].map(sg =>
      call('uid-a', 'log_gravity_reading', { batchId: id, specificGravity: sg, isFinal: true })));
    expect(results.filter(r => !r.isError)).toHaveLength(1);
    for (const lost of results.filter(r => r.isError)) expect(lost.text).toMatch(/already has a final reading/);
  });

  it("says nothing about another user's final reading", async () => {
    const theirs = (await call('uid-b', 'create_batch', { name: 'Private', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    await call('uid-b', 'log_gravity_reading', { batchId: theirs, specificGravity: 0.996, date: '2026-02-01', isFinal: true });
    const res = await call('uid-a', 'log_gravity_reading', { batchId: theirs, specificGravity: 1.0, isFinal: true });
    expect(res.isError).toBe(true);
    expect(res.text).not.toMatch(/final reading|0\.996/);
  });

  it('reopening a batch clears its completion date', async () => {
    const id = (await call('uid-a', 'create_batch', { name: 'Reopened', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    await call('uid-a', 'update_batch', { batchId: id, fermentationCompleted: true, fermentationCompletedAt: '2026-01-10' });
    const reopened = await call('uid-a', 'update_batch', { batchId: id, fermentationCompleted: false });
    expect(reopened.isError, reopened.text).toBe(false);
    const read = await call('uid-a', 'get_batch', { batchId: id, sections: ['notes'] });
    expect(read.data.batch.fermentationCompleted).toBe(false);
    expect(read.data.batch.fermentationCompletedAt).toBeUndefined();
  });

  it('keeps the date of a batch already marked complete', async () => {
    const id = (await call('uid-a', 'create_batch', { name: 'Done', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    await call('uid-a', 'update_batch', { batchId: id, fermentationCompleted: true, fermentationCompletedAt: '2026-01-10' });
    const again = await call('uid-a', 'update_batch', { batchId: id, fermentationCompleted: true, name: 'Done!' });
    expect(again.isError, again.text).toBe(false);
    const read = await call('uid-a', 'get_batch', { batchId: id, sections: ['notes'] });
    expect(read.data.batch.fermentationCompletedAt).toMatch(/^2026-01-10/);
  });

  it("still lets the apps edit a row that uses another author's imported ingredient", async () => {
    await call('uid-a', 'get_account');
    await call('uid-b', 'get_account');
    const { eq } = m.orm;
    const [category] = await m.db.select().from(m.schema.ingredientCategories);
    const [theirs, alsoTheirs] = await m.db
      .insert(m.schema.ingredients)
      .values([
        { name: 'Imported Blend', categoryId: category.id, userId: 'uid-b' },
        { name: 'Other Secret', categoryId: category.id, userId: 'uid-b' },
      ])
      .returning();
    const [pounds] = await m.db.select().from(m.schema.units).where(eq(m.schema.units.key, 'pounds'));
    const batchId = (await call('uid-a', 'create_batch', { name: 'Imported', volume: 1, volumeUnit: 'gallons' })).data.created.id;
    // What importing a public batch leaves behind: a row pointing at the author's ingredient.
    const [row] = await m.db
      .insert(m.schema.batchIngredients)
      .values({ batchId, ingredientId: theirs.id, amount: 1, unitId: pounds.id })
      .returning();

    const [userA] = await m.db.select().from(m.schema.users).where(eq(m.schema.users.id, 'uid-a'));
    const { apiClientFor } = await import('./apiClient.js');
    const api = apiClientFor(m.app, userA);
    const put = (ingredientId: number) =>
      api.batches[':batchId'].ingredients[':id'].$put({
        param: { batchId: String(batchId), id: String(row.id) },
        json: { ingredientId, amount: 2, unitId: pounds.id },
      });
    expect((await put(theirs.id)).status).toBe(200);
    expect((await put(alsoTheirs.id)).status).toBe(404);
  });

  it('turns a route validation error into words the model can act on', async () => {
    const created = await call('uid-a', 'create_batch', { name: 'Feeds', volume: 1, volumeUnit: 'gallons' });
    const res = await call('uid-a', 'log_step_feed', {
      batchId: created.data.created.id,
      preFeedingSg: 1.05,
      postFeedingSg: 1.02,
    });
    expect(res.isError).toBe(true);
    expect(res.text).toMatch(/postFeedingSg/);
  });

  it('rejects a refreshed token for a pre-reset consent but accepts a new consent', async () => {
    const now = Math.floor(Date.now() / 1000);
    const request = async (sid: string, iat: number) => m.door.request(CONFIG.resourceUrl.href, {
      method: 'POST',
      headers: { authorization: `Bearer ${await bearer('uid-a', sid, iat)}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    expect((await request('old', now - 120)).status).toBe(200);
    firebaseUsers.get('uid-a')!.tokensValidAfterTime = new Date((now - 60) * 1000).toUTCString();
    expect((await request('old', now)).status).toBe(403);
    expect((await request('new', now)).status).toBe(200);
  });

  it('refuses a disabled account', async () => {
    firebaseUsers.set('uid-c', { disabled: true, emailVerified: true, email: 'c@example.test' });
    const res = await m.door.request(CONFIG.resourceUrl.href, {
      method: 'POST',
      headers: { authorization: `Bearer ${await bearer('uid-c')}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    expect(res.status).toBe(403);
  });

  it('logs each call with its AI app, tool, batch and outcome', async () => {
    const created = await call('uid-a', 'create_batch', { name: 'Logged', volume: 1, volumeUnit: 'gallons' });
    await call('uid-a', 'get_batch', { batchId: created.data.created.id });
    await call('uid-a', 'get_batch', { batchId: 999999 });

    const rows = await settledLog();
    expect(rows.map(r => r.error)).toEqual([null, null, 'HTTP 404']);
    expect(rows.map(r => [r.tool, r.batchId, r.outcome])).toEqual([
      ['create_batch', created.data.created.id, 'ok'],
      ['get_batch', created.data.created.id, 'ok'],
      ['get_batch', 999999, 'error'],
    ]);
    expect(rows.every(r => r.userId === 'uid-a' && r.oauthClientId === 'https://claude.ai/oauth/mcp-oauth-client-metadata')).toBe(true);
  });

  it('keeps the in-process door shut to the network', async () => {
    // Only a Symbol-keyed env value hands a user over; a look-alike string key does nothing.
    const res = await m.app.request('/api/batches', {}, { 'meadcorner.inProcessUser': { id: 'uid-a', email: null } });
    expect(res.status).toBe(401);
  });
});
