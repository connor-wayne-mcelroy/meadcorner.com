import { rateLimiter } from 'hono-rate-limiter'
import type { MiddlewareHandler } from 'hono'
import type { Context } from 'hono'
import { inProcessUser } from '../mcp/inProcess.js'

export function getIpFromHeaders(c: Context): string {
    return (
        c.req.header('x-forwarded-for')?.split(',')[0].trim() ??
        c.req.header('x-real-ip') ??
        c.req.header('cf-connecting-ip') ??
        'unknown'
    )
}

const ipLimiter: MiddlewareHandler = rateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 500,
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    keyGenerator: (c) => {
        const userId = c.get('user')?.id
        return userId ?? getIpFromHeaders(c)
    },
})

// Requests the MCP door makes in-process would all share the `unknown` IP key, so
// they skip this limiter; the door has its own per-user limit (../mcp/oauth.ts).
export const limiter: MiddlewareHandler = (c, next) =>
    inProcessUser(c) ? next() : ipLimiter(c, next)

// Per-user limit, applied after withAuth. The IP limiter above runs before
// sign-in is known, so it keys on the address: a stolen token used from many
// addresses would get its full allowance at each one. This caps the account
// itself. Set above the IP limit so one person on a phone and a laptop never
// meets it. In memory, so each API instance keeps its own count.
export function perUserLimiter(limit: number, windowMs: number): MiddlewareHandler {
    const byUser: MiddlewareHandler = rateLimiter({
        windowMs,
        limit,
        standardHeaders: false,
        keyGenerator: (c) => `user:${c.get('user').id}`,
        message: { error: 'Too many requests, please try again later.' },
    })
    // The MCP door has its own per-user limit (../mcp/oauth.ts).
    return (c, next) => (inProcessUser(c) ? next() : byUser(c, next))
}

export const userLimiter = perUserLimiter(1000, 15 * 60 * 1000)
