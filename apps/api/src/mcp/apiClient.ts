import type { Hono } from 'hono';
import { hc, type ClientResponse } from 'hono/client';
import type { BatchesType } from '../routes/batches.js';
import type { CarbonationTypesType } from '../routes/carbonationTypes.js';
import type { HydrometersType } from '../routes/hydrometers.js';
import type { IngredientCategoriesType } from '../routes/ingredientCategories.js';
import type { IngredientsType } from '../routes/ingredients.js';
import type { InsightsType } from '../routes/insights.js';
import type { UnitsType } from '../routes/units.js';
import type { UsersType } from '../routes/users.js';
import { inProcessEnv, type InProcessUser } from './inProcess.js';

/**
 * MCP tools never touch the database. They call the REST routes in-process, as the user
 * the MCP door verified, so every validation, 404 and ownership check an app user gets
 * applies to the AI app too. `app.request` runs the whole middleware chain without a
 * socket; withAuth takes the user from the request's env (./inProcess.ts).
 */
const BASE = 'http://in-process.meadcorner/api';

// The app is generic over its own Env; the client only needs `request`.
type RequestingApp = Pick<Hono<any>, 'request'>;

export function apiClientFor(app: RequestingApp, user: InProcessUser) {
  const env = inProcessEnv(user);
  const fetch: typeof globalThis.fetch = async (input, init) =>
    app.request(input instanceof Request ? input : String(input), init, env);
  const opts = { fetch };
  return {
    batches: hc<BatchesType>(`${BASE}/batches`, opts),
    carbonationTypes: hc<CarbonationTypesType>(`${BASE}/carbonation-types`, opts),
    hydrometers: hc<HydrometersType>(`${BASE}/hydrometers`, opts),
    ingredientCategories: hc<IngredientCategoriesType>(`${BASE}/ingredient-categories`, opts),
    ingredients: hc<IngredientsType>(`${BASE}/ingredients`, opts),
    insights: hc<InsightsType>(`${BASE}/insights`, opts),
    units: hc<UnitsType>(`${BASE}/units`, opts),
    users: hc<UsersType>(`${BASE}/users`, opts),
  };
}

export type ApiClient = ReturnType<typeof apiClientFor>;

/** A route answered with an error. `message` is written for the model to act on. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type SuccessStatus = 200 | 201 | 202 | 203 | 204 | 206;

/** The JSON a typed client response carries when it succeeds. */
export type OkBody<R> = R extends ClientResponse<infer T, infer S, 'json'>
  ? [Extract<S, SuccessStatus>] extends [never]
    ? never
    : T
  : never;

/** Awaits a client call and returns its success body, or throws ApiError with the route's own message. */
export async function ok<R extends ClientResponse<unknown, number, string>>(call: Promise<R>): Promise<OkBody<R>> {
  const res = await call;
  if (res.ok) return (await res.json()) as OkBody<R>;
  const body = await res.json().catch(() => null);
  throw new ApiError(res.status, errorMessage(res.status, body));
}

/**
 * Error bodies come in two shapes: `{ error: string }` from the handlers, and
 * @hono/zod-validator's `{ success: false, error: { issues } }` (or its name/message form).
 */
function errorMessage(status: number, body: unknown): string {
  const error = (body as { error?: unknown } | null)?.error;
  if (typeof error === 'string' && error) return error;
  const message = (error as { message?: unknown } | undefined)?.message;
  // Zod 4's ZodError serializes without `issues`: they arrive as a JSON array
  // in `message` instead.
  let issues = (error as { issues?: unknown } | undefined)?.issues;
  if (!Array.isArray(issues) && typeof message === 'string' && message.trimStart().startsWith('[')) {
    try {
      issues = JSON.parse(message);
    } catch {
      // Not JSON after all: fall through to the plain message.
    }
  }
  if (Array.isArray(issues) && issues.length) {
    return issues
      .map(issue => {
        const { path, message } = issue as { path?: unknown[]; message?: string };
        return path?.length ? `${path.join('.')}: ${message}` : String(message);
      })
      .join('; ');
  }
  if (typeof message === 'string' && message) return message;
  return `The request failed (${status}).`;
}
