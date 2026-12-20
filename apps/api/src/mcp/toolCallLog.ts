import { db } from '../drizzleClient.js';
import { mcpToolCalls } from '../db/schema.js';

export type McpToolCall = {
  userId: string;
  oauthClientId: string;
  tool: string;
  batchId: number | null;
  outcome: 'ok' | 'error';
  error: string | null;
  durationMs: number;
};

/** Writes in flight. Past this, rows are dropped rather than queued behind a slow database. */
const MAX_PENDING = 200;
const pending = new Set<Promise<void>>();

type Insert = (row: McpToolCall) => Promise<unknown>;

const insertRow: Insert = row =>
  db.insert(mcpToolCalls).values({
    ...row,
    oauthClientId: row.oauthClientId.slice(0, 500),
    error: row.error?.slice(0, 1000) ?? null,
  });

/**
 * Records one tool call, fail-soft: never awaited by the caller and never throws. A
 * database that is down, slow or missing the table costs the row and a warning, never the
 * call. Same design as Data Studio's toolCallLog.
 */
export function recordMcpToolCall(row: McpToolCall, insert: Insert = insertRow): void {
  if (pending.size >= MAX_PENDING) {
    console.warn('[MCP] Tool-call log backed up; dropping a row for', row.tool);
    return;
  }
  const write: Promise<void> = Promise.resolve()
    .then(() => insert(row))
    .then(
      () => undefined,
      () => console.warn('[MCP] Tool-call log write failed')
    )
    .finally(() => pending.delete(write));
  pending.add(write);
}

/** Resolves once every write started so far has finished. For tests and shutdown. */
export async function settleMcpToolCallLog(): Promise<void> {
  while (pending.size) await Promise.all(pending);
}
