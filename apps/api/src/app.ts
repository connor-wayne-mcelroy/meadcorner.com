import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import batches from './routes/batches.js';
import ingredients from './routes/ingredients.js';
import ingredientCategories from './routes/ingredientCategories.js';
import units, { listUnits } from './routes/units.js';
import carbonationTypes from './routes/carbonationTypes.js';
import publicRouter from './routes/public.js';
import insights from './routes/insights.js';
import usersRouter from './routes/users.js';
import tags from './routes/tags/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { limiter, userLimiter } from './middleware/limiter.js';
import { withAuth } from './middleware/withAuth.js';
import { cors } from './middleware/cors.js';
import stripeRouter from './routes/stripe.js';
import promoRouter from './routes/promo.js';
import hooksRouter from './routes/hooks.js';
import cspReportRouter from './routes/cspReport.js';
import hydrometersRouter from './routes/hydrometers.js';
import { mcpOAuthConfigFromEnv, registerMcpOAuthRoute } from './mcp/oauth.js';
import { makeMcpRequestHandler } from './mcp/server.js';
import { mcpAuthRouter } from './mcp/workosConnect.js';
import remindersRouter from './routes/reminders.js';

// Built here and served from index.ts, so tests can exercise the real
// middleware order without starting a server.
export const app = new Hono()

app.onError(errorHandler)

// Hydrometer ingest (/hooks/<brand>/<token>). Outside /api/* on purpose: no
// CORS, global limiter or Firebase auth. See routes/hooks.ts.
app.route('/hooks', hooksRouter);

// CSP violation reports from the web app. Outside /api/* on purpose: a page with
// many violations would otherwise spend the visitor's API rate limit. It has its
// own small per-IP limit. See routes/cspReport.ts.
app.route('/csp-report', cspReportRouter);

// MCP connector (/mcp and its OAuth discovery documents). Outside /api/* on
// purpose: AI apps call it server-to-server with an AuthKit token, not a Firebase
// one, so no CORS, IP limiter or withAuth. Its tools call the /api routes
// in-process as the verified user. Off until configured. See docs/plans/mcp-server.md.
const mcpConfig = mcpOAuthConfigFromEnv();
if (mcpConfig) {
  registerMcpOAuthRoute(app, mcpConfig, makeMcpRequestHandler(app));
  console.log('[MCP] OAuth door enabled at', mcpConfig.resourceUrl.href);
}

app.use('/api/*', cors)
app.use('/api/*', limiter)

// No API request legitimately sends more than a few KB of JSON (photos go
// straight to Firebase Storage), so cap bodies before anything parses them.
const MAX_API_BODY_BYTES = 1024 * 1024
app.use('/api/*', bodyLimit({
  maxSize: MAX_API_BODY_BYTES,
  onError: (c) => c.json({ error: 'Request body too large' }, 413),
}))

// Register public routes BEFORE applying authentication middleware
app.route('/api/public', publicRouter);
app.route('/api/tags', tags); // Tags route has both public and protected endpoints
// Only this exact method and path: /api/units/:id and every mutation still go
// through withAuth below. The public calculators need units before sign-in.
app.get('/api/units', listUnits);

// Stripe routes
app.route('/api/stripe', stripeRouter);

// Apply authentication to all other /api/* routes
app.use('/api/*', withAuth)
app.use('/api/*', userLimiter)

// Register protected routes
app.route('/api/batches', batches);
app.route('/api/ingredients', ingredients);
app.route('/api/ingredient-categories', ingredientCategories);
app.route('/api/units', units);
app.route('/api/carbonation-types', carbonationTypes);
app.route('/api/users', usersRouter);
app.route('/api/insights', insights);
app.route('/api/promo', promoRouter);
app.route('/api/hydrometers', hydrometersRouter);
app.route('/api/mcp-auth', mcpAuthRouter());
app.route('/api/reminders', remindersRouter);
