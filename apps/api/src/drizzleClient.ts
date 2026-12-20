import { errorCategory } from './middleware/errorHandler.js';
import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './db/schema.js';
import 'dotenv/config';

// A pool, not a single Client: db.transaction() needs a dedicated connection
// per transaction. On one shared Client, a transaction's BEGIN/COMMIT would
// wrap whatever other requests happened to query in between, and row locks
// (SELECT … FOR UPDATE) would never block anything because every request
// would be the same session.
export const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

// An idle client erroring (e.g. the server restarting) is emitted on the pool;
// without a listener Node treats it as an unhandled 'error' event and exits.
pool.on('error', (err) => {
    console.error('[DB] Idle client error:', errorCategory(err));
});

export const db = drizzle(pool, { schema });
