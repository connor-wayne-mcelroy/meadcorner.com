import { cors as honoCors } from 'hono/cors'

// Railway sets RAILWAY_ENVIRONMENT_NAME. Keep unknown hosted environments closed.
const preview = /^https:\/\/mead-corner-[a-z0-9-]+-sandbox-preview\.vercel\.app$/

export function isAllowedOrigin(origin: string): boolean {
    switch (process.env.RAILWAY_ENVIRONMENT_NAME) {
        case 'production':
            return origin === 'https://journal.example.test' || origin === 'https://www.journal.example.test'
        case 'staging':
            return origin === 'https://preview.journal.example.test' || preview.test(origin)
        case undefined:
            return process.env.NODE_ENV !== 'production' && origin === 'http://localhost:5173'
        default:
            return false
    }
}

export const cors = honoCors({
    origin: (origin) => (origin && isAllowedOrigin(origin) ? origin : null),
    // Listed explicitly so preflights never echo arbitrary request headers
    // back (and older Hono parsed that list unsafely: GHSA-8j4g-w8fx-2239).
    // The clients only send these two.
    allowHeaders: ['Authorization', 'Content-Type'],
})
