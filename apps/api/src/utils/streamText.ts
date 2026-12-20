import { errorCategory } from '../middleware/errorHandler.js';
import type { ServerResponse } from 'node:http';
import type { Context } from 'hono';

// How long a stream may wait for the client to ask for the next chunk before
// it gives up. A generator can hold a database connection and transaction
// between chunks, so a client that stops reading without closing the
// connection mustn't keep them forever.
const IDLE_TIMEOUT_MS = 5 * 60 * 1000;

// The longest a stream may run in all, however steadily the client reads. An
// export holds one database snapshot for its whole run, and an old snapshot
// holds back vacuum across the database, so a very slow download is cut off
// (and fails on the client) rather than left to run for hours.
const MAX_DURATION_MS = 30 * 60 * 1000;

export type StreamTextOptions = { idleTimeoutMs?: number; maxDurationMs?: number };

// Sends the chunks of an async generator as the response body, closing the
// generator (so its finally blocks run) however the response ends: the last
// chunk, an error, the client going away, the client going quiet, or the
// stream running past its deadline.
//
// The first chunk is pulled before answering, so a failure before it becomes
// an ordinary error response instead of a truncated 200. A failure after it
// aborts the connection, so the client sees a failed download rather than a
// complete-looking file that stops early.
export async function streamText(
  c: Context,
  chunks: AsyncGenerator<string>,
  headers: Record<string, string>,
  { idleTimeoutMs = IDLE_TIMEOUT_MS, maxDurationMs = MAX_DURATION_MS }: StreamTextOptions = {},
): Promise<Response> {
  const first = await chunks.next();
  // HEAD gets the headers only; the body would be dropped unread.
  if (c.req.method === 'HEAD') {
    await chunks.return(undefined);
    return c.body(null, 200, headers);
  }

  // Erroring the body stream alone isn't enough under @hono/node-server: if
  // the error lands while the adapter is still reading the first chunks
  // without blocking, it ends the response cleanly with a Content-Length for
  // what it has. Destroying the Node response resets the connection instead.
  const outgoing = (c.env as { outgoing?: ServerResponse } | undefined)?.outgoing;
  const encoder = new TextEncoder();
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const clearTimers = () => {
    clearTimeout(idleTimer);
    clearTimeout(deadline);
  };

  const stop = (controller: ReadableStreamDefaultController<Uint8Array>, reason: string) => {
    clearTimers();
    if (stopped) return;
    stopped = true;
    const err = new Error(reason);
    outgoing?.destroy(err);
    try {
      controller.error(err);
    } catch {
      // Already closed or errored.
    }
    chunks.return(undefined).catch((err) => console.error('[Export] Closing stream failed:', errorCategory(err)));
  };
  const armIdleTimer = (controller: ReadableStreamDefaultController<Uint8Array>) => {
    idleTimer = setTimeout(() => stop(controller, 'Client stopped reading'), idleTimeoutMs);
    idleTimer.unref?.();
  };

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const signal = c.req.raw.signal;
      if (signal?.aborted) {
        stop(controller, 'Client went away');
        return;
      }
      signal?.addEventListener('abort', () => stop(controller, 'Client went away'), { once: true });
      if (first.done) {
        stopped = true;
        controller.close();
        return;
      }
      deadline = setTimeout(() => stop(controller, 'Export took too long'), maxDurationMs);
      deadline.unref?.();
      controller.enqueue(encoder.encode(first.value));
      armIdleTimer(controller);
    },
    async pull(controller) {
      clearTimeout(idleTimer);
      if (stopped) return;
      try {
        const next = await chunks.next();
        if (stopped) return;
        if (next.done) {
          stopped = true;
          clearTimers();
          controller.close();
          return;
        }
        controller.enqueue(encoder.encode(next.value));
        armIdleTimer(controller);
      } catch (err) {
        stopped = true;
        clearTimers();
        console.error('[Export] Export failed mid-stream:', errorCategory(err));
        // The server adapter may log the stream error separately.
        const failure = new Error('Export interrupted');
        outgoing?.destroy(failure);
        controller.error(failure);
      }
    },
    async cancel() {
      clearTimers();
      stopped = true;
      await chunks.return(undefined).catch((err) => console.error('[Export] Closing stream failed:', errorCategory(err)));
    },
  });

  return c.body(body, 200, headers);
}
