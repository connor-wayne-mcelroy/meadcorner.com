import { and, eq, isNull, sql } from 'drizzle-orm';
import { db } from '../../drizzleClient.js';
import { hydrometerIngestTokens } from '../../db/schema.js';
import {
  decryptIngestToken,
  encryptIngestToken,
  generateIngestToken,
  hashIngestToken,
} from '../../utils/hydrometerTokens.js';
import type { Executor } from './common.js';

// RAPT Brew Data Streams send a fixed JSON format (no user template), so
// setup only needs the URLs. See utils/hydrometerPayload.ts for the shapes.
export type HydrometerSetup = {
  urls: { rapt: string; tilt: string; custom: string };
  lastRejectionAt: Date | null;
  lastRejectionReason: string | null;
};

async function findActiveToken(executor: Executor, userId: string) {
  const [row] = await executor.select()
    .from(hydrometerIngestTokens)
    .where(and(eq(hydrometerIngestTokens.userId, userId), isNull(hydrometerIngestTokens.revokedAt)))
    .limit(1);
  return row ?? null;
}

async function insertToken(executor: Executor, userId: string) {
  const token = generateIngestToken();
  // The partial unique index allows one active token per user; a concurrent
  // request that got there first wins and we read its row instead.
  await executor.insert(hydrometerIngestTokens)
    .values({ userId, tokenHash: hashIngestToken(token), tokenCiphertext: encryptIngestToken(token) })
    .onConflictDoNothing();
}

function toSetup(row: typeof hydrometerIngestTokens.$inferSelect, origin: string): HydrometerSetup {
  const token = decryptIngestToken(row.tokenCiphertext);
  return {
    urls: {
      rapt: `${origin}/hooks/rapt/${token}`,
      tilt: `${origin}/hooks/tilt/${token}`,
      custom: `${origin}/hooks/custom/${token}`,
    },
    lastRejectionAt: row.lastRejectionAt,
    lastRejectionReason: row.lastRejectionReason,
  };
}

// Returns the account's ingest URLs, creating the token on first use. Showing
// setup again never rotates the token, because every sender shares it.
export async function getHydrometerSetup(userId: string, origin: string): Promise<HydrometerSetup> {
  let row = await findActiveToken(db, userId);
  if (!row) {
    await insertToken(db, userId);
    row = await findActiveToken(db, userId);
  }
  if (!row) throw new Error('Ingest token missing after insert');
  return toSetup(row, origin);
}

export async function rotateIngestToken(userId: string, origin: string): Promise<HydrometerSetup> {
  const row = await db.transaction(async (tx) => {
    await tx.update(hydrometerIngestTokens)
      .set({ revokedAt: sql`now()` })
      .where(and(eq(hydrometerIngestTokens.userId, userId), isNull(hydrometerIngestTokens.revokedAt)));
    await insertToken(tx, userId);
    return findActiveToken(tx, userId);
  });
  if (!row) throw new Error('Ingest token missing after rotation');
  return toSetup(row, origin);
}
