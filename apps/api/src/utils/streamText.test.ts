import { serve, type ServerType } from '@hono/node-server';
import { Hono } from 'hono';
import type { AddressInfo } from 'node:net';
import { describe, expect, it, vi } from 'vitest';
import { streamText, type StreamTextOptions } from './streamText.js';

// A generator that records whether its finally block ran, the way an export
// releases its database connection.
function tracked(chunks: string[], failAt?: number) {
  const state = { closed: false };
  async function* generate() {
    try {
      for (const [i, chunk] of chunks.entries()) {
        if (i === failAt) throw new Error('boom');
        yield chunk;
      }
    } finally {
      state.closed = true;
    }
  }
  return { state, chunks: generate() };
}

function appFor(make: () => AsyncGenerator<string>, options?: StreamTextOptions) {
  return new Hono().get('/', (c) => streamText(c, make(), { 'Content-Type': 'text/plain' }, options));
}

describe('streamText', () => {
  it('keeps internal failures out of the adapter error and diagnostics', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const t = tracked(['a', 'b'], 1);
      const res = await appFor(() => t.chunks).request('/');
      await expect(res.text()).rejects.toThrow('Export interrupted');
      expect(log.mock.calls).toEqual([['[Export] Export failed mid-stream:', 'unexpected']]);
      expect(t.state.closed).toBe(true);
    } finally {
      log.mockRestore();
    }
  });

  it('streams every chunk and closes the generator', async () => {
    const t = tracked(['a', 'b', 'c']);
    const res = await appFor(() => t.chunks).request('/');
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('abc');
    expect(t.state.closed).toBe(true);
  });

  it('fails before answering when the first chunk fails', async () => {
    const t = tracked(['a'], 0);
    const res = await appFor(() => t.chunks).request('/');
    expect(res.status).toBe(500);
    expect(t.state.closed).toBe(true);
  });

  it('closes the generator when the body is cancelled', async () => {
    const t = tracked(['a', 'b', 'c']);
    const res = await appFor(() => t.chunks).request('/');
    const reader = res.body!.getReader();
    await reader.read();
    await reader.cancel();
    expect(t.state.closed).toBe(true);
  });

  it('closes the generator when the client stops reading', async () => {
    const t = tracked(['a', 'b', 'c']);
    const res = await appFor(() => t.chunks, { idleTimeoutMs: 20 }).request('/');
    expect(res.status).toBe(200);
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(t.state.closed).toBe(true);
    await expect(res.text()).rejects.toThrow('Client stopped reading');
  });

  it('cuts off a stream that runs past its deadline, even while the client reads', async () => {
    async function* endless() {
      try {
        for (;;) {
          yield 'x';
          await new Promise((resolve) => setTimeout(resolve, 5));
        }
      } finally {
        closed = true;
      }
    }
    let closed = false;
    const res = await appFor(endless, { maxDurationMs: 50 }).request('/');
    expect(res.status).toBe(200);
    await expect(res.text()).rejects.toThrow('Export took too long');
    // return() runs once the chunk in progress settles.
    await vi.waitFor(() => expect(closed).toBe(true));
  });

  it('answers HEAD with headers only and closes the generator', async () => {
    const t = tracked(['a', 'b']);
    const res = await appFor(() => t.chunks).request('/', { method: 'HEAD' });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/plain');
    expect(t.state.closed).toBe(true);
  });

  // Through the Node adapter the app runs on in production, where an error
  // that lands while the adapter reads the first chunks without blocking used
  // to end the response cleanly, with a Content-Length for what it had.
  describe('over HTTP', () => {
    async function withServer(app: Hono, run: (url: string) => Promise<void>) {
      const server: ServerType = await new Promise((resolve) => {
        const s = serve({ fetch: app.fetch, port: 0, hostname: '127.0.0.1' }, () => resolve(s));
      });
      try {
        await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
      } finally {
        await new Promise((resolve) => server.close(resolve));
      }
    }

    // Middleware that replaces c.res after the handler (as the rate limiter's
    // headers and CORS can) turns the adapter's lightweight response into a
    // real one, which it pre-reads before sending headers.
    function rewrapped(make: () => AsyncGenerator<string>) {
      return new Hono()
        .use(async (c, next) => {
          await next();
          c.res = new Response(c.res.body, c.res);
        })
        .get('/', (c) => streamText(c, make(), { 'Content-Type': 'text/plain' }));
    }

    it.each([
      ['as returned', appFor],
      ['after middleware replaces the response', rewrapped],
    ])('fails the download when the chunk after the first fails at once (%s)', async (_, build) => {
      const t = tracked(['a', 'b', 'c'], 1);
      // The connection is reset: before the headers or during the body,
      // depending on when the adapter sees the error. Never a clean 200.
      await withServer(build(() => t.chunks), async (url) => {
        await expect(fetch(url).then((res) => res.text())).rejects.toThrow();
      });
      expect(t.state.closed).toBe(true);
    });

    it('fails the download when a later chunk fails after a wait', async () => {
      async function* slowFailure() {
        yield 'a';
        await new Promise((resolve) => setTimeout(resolve, 30));
        yield 'b';
        await new Promise((resolve) => setTimeout(resolve, 30));
        throw new Error('boom');
      }
      await withServer(appFor(slowFailure), async (url) => {
        const res = await fetch(url);
        expect(res.status).toBe(200);
        await expect(res.text()).rejects.toThrow();
      });
    });

    it('sends the whole body when nothing fails', async () => {
      const t = tracked(['a', 'b', 'c']);
      await withServer(appFor(() => t.chunks), async (url) => {
        const res = await fetch(url);
        expect(await res.text()).toBe('abc');
      });
      expect(t.state.closed).toBe(true);
    });
  });
});
