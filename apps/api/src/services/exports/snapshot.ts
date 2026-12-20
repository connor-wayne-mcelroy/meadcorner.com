import { errorCategory } from '../../middleware/errorHandler.js';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { pool } from '../../drizzleClient.js';
import * as schema from '../../db/schema.js';

export type SnapshotDb = NodePgDatabase<typeof schema>;

// Each running export holds a connection from the shared pool (10 by default)
// until its download finishes. This caps them, across all export routes on
// this instance, so a few slow downloads can't take the connections ordinary
// requests and hydrometer ingest need.
export const MAX_ACTIVE_EXPORTS = 3;
let activeExports = 0;

// Thrown on the generator's first next() when MAX_ACTIVE_EXPORTS exports are
// already running. Routes answer it with 503 and Retry-After.
export class ExportsBusyError extends Error {
  constructor() {
    super('Too many exports in progress');
    this.name = 'ExportsBusyError';
  }
}

// Database-side limits on an export's transaction, so a stalled export ends
// and gives back its slot and connection even when nothing on the Node side
// notices: a statement waiting on a lock or a slow plan fails after
// STATEMENT_TIMEOUT, and a transaction left idle between chunks is ended by
// the server a minute after streamText's own five-minute idle timeout.
export const EXPORT_STATEMENT_TIMEOUT_MS = 60 * 1000;
export const EXPORT_IDLE_IN_TRANSACTION_TIMEOUT_MS = 6 * 60 * 1000;

// Runs a streaming export inside one REPEATABLE READ READ ONLY transaction,
// so every query sees the same snapshot: a hydrometer backfill that commits
// halfway through can't move readings from a section not yet read to one
// already written. The transaction opens on the generator's first next() and
// is rolled back and its connection released whenever the generator stops:
// after the last chunk, on an error, or on return() (the response stream was
// cancelled because the client went away).
//
// return() can't run while a query is in flight: it waits behind it. So when
// `signal` aborts (the client disconnected) during a query, the connection is
// closed, which fails the query at once and lets the generator unwind.
export async function* inSnapshot<T>(
  body: (tx: SnapshotDb) => AsyncGenerator<T>,
  signal?: AbortSignal,
  timeouts = { statementMs: EXPORT_STATEMENT_TIMEOUT_MS, idleInTransactionMs: EXPORT_IDLE_IN_TRANSACTION_TIMEOUT_MS },
): AsyncGenerator<T> {
  if (activeExports >= MAX_ACTIVE_EXPORTS) throw new ExportsBusyError();
  activeExports++;
  try {
    if (signal?.aborted) return;
    const client = await pool.connect();
    // The server can drop a checked-out connection between chunks (restart,
    // idle timeout). Without a listener that 'error' event would crash Node.
    const onError = (err: Error) => console.error('[Export] Snapshot connection error:', errorCategory(err));
    client.on('error', onError);

    // True while the generator waits at a yield, where return() works.
    let suspended = false;
    let closed = false;
    const onAbort = () => {
      if (suspended || closed) return;
      closed = true;
      // Releasing with an error makes the pool end the connection, which
      // destroys the socket when a query is active.
      client.release(new Error('Export cancelled: client went away'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });

    let broken: Error | undefined;
    try {
      await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
      await client.query(
        `SELECT set_config('statement_timeout', $1, true), set_config('idle_in_transaction_session_timeout', $2, true)`,
        [String(timeouts.statementMs), String(timeouts.idleInTransactionMs)],
      );
      if (signal?.aborted) onAbort();
      for await (const chunk of body(drizzle(client, { schema }))) {
        suspended = true;
        yield chunk;
        suspended = false;
      }
    } finally {
      suspended = false;
      signal?.removeEventListener('abort', onAbort);
      // Already released (and closed) when the client went away.
      if (!closed) {
        try {
          await client.query('ROLLBACK');
        } catch (err) {
          broken = err instanceof Error ? err : new Error(String(err));
        }
        // A connection that couldn't roll back is destroyed instead of
        // pooled, and keeps the listener while it closes.
        if (!broken) client.off('error', onError);
        client.release(broken);
      }
    }
  } finally {
    activeExports--;
  }
}
