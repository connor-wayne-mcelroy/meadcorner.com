import { hc } from 'hono/client';
import { getAuth } from 'firebase/auth';
import type {
  UnitsType,
  CarbonationTypesType,
  IngredientCategoriesType,
  IngredientsType,
  InsightsType,
  UsersType,
  TagsType,
  BatchesType,
  PublicType,
  HydrometersType,
  McpAuthType,
} from '@meadcorner/api/app-type';

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

const authedFetch: typeof fetch = async (input, init) => {
  const headers = new Headers(init?.headers);

  const currentUser = getAuth().currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      headers.set('Authorization', `Bearer ${token}`);
    } catch {
      // Let the request proceed tokenless; server will reject and the
      // 401/403 branch below handles the redirect.
    }
  }

  const res = await fetch(input, { ...init, headers });

  if (res.status === 401 || res.status === 403) {
    if (!window.location.pathname.startsWith('/signin')) {
      const redirect = encodeURIComponent(
        window.location.pathname + window.location.search
      );
      window.location.assign(`/signin?redirect=${redirect}`);
    }
  }

  return res;
};

const baseUrl = import.meta.env.VITE_API_BASE_URL;
const opts = { fetch: authedFetch };

export const carbonationTypesClient = hc<CarbonationTypesType>(`${baseUrl}/carbonation-types`, opts);
export const ingredientCategoriesClient = hc<IngredientCategoriesType>(`${baseUrl}/ingredient-categories`, opts);
export const ingredientsClient = hc<IngredientsType>(`${baseUrl}/ingredients`, opts);
export const insightsClient = hc<InsightsType>(`${baseUrl}/insights`, opts);
export const usersClient = hc<UsersType>(`${baseUrl}/users`, opts);
export const tagsClient = hc<TagsType>(`${baseUrl}/tags`, opts);

// Unauthenticated client for public tag endpoints (QR scan flow).
// Shares the TagsType so the /:token and /:token/review paths infer correctly
// but skips the Firebase token attachment and 401/403 redirect.
export const publicTagsClient = hc<TagsType>(`${baseUrl}/tags`);
export const batchesClient = hc<BatchesType>(`${baseUrl}/batches`, opts);
export const hydrometersClient = hc<HydrometersType>(`${baseUrl}/hydrometers`, opts);

// Public routes are accessible without sign-in. We still attach the Firebase
// token when available (the /public/batches/:id/view endpoint uses it to skip
// counting self-views), but we do NOT redirect to sign-in on 401/403 — those
// status codes from a public endpoint don't imply "log in."
const softAuthedFetch: typeof fetch = async (input, init) => {
  const headers = new Headers(init?.headers);
  const currentUser = getAuth().currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      headers.set('Authorization', `Bearer ${token}`);
    } catch {
      // Ignore token failures on public endpoints.
    }
  }
  return fetch(input, { ...init, headers });
};

export const publicClient = hc<PublicType>(`${baseUrl}/public`, { fetch: softAuthedFetch });

// Connecting an AI app: a 401/403 here means the account can't connect right now (disabled,
// unverified), not "sign in again". The /connect page shows it in place, since the one-time
// connection id is already spent and a redirect would lose the explanation.
export const mcpAuthClient = hc<McpAuthType>(`${baseUrl}/mcp-auth`, { fetch: softAuthedFetch });
// GET /api/units is public (the calculators need it before sign-in), so a
// failure here must leave the visitor where they are rather than send them to
// sign-in. The web app only reads units; mutations are admin-only.
export const unitsClient = hc<UnitsType>(`${baseUrl}/units`, { fetch: softAuthedFetch });

// Replaces the pre-RPC axios behavior of reading error.response.data.message
// / .error off failed requests. On non-ok responses, tries to read the JSON
// body's message/error field; falls back to the passed label + status if the
// body can't be parsed. Always throws — only call on the !ok branch.
// Structural type so both fetch's Response and hono/client's ClientResponse
// satisfy it — hc's ClientResponse doesn't extend Response in the type system
// even though it's the same object at runtime.
type OkResponse = { ok: boolean; status: number; json(): Promise<unknown> };

export async function ensureOk(res: OkResponse, fallback: string): Promise<void> {
  if (res.ok) return;
  let message = fallback;
  let code: string | undefined;
  try {
    const body = await res.json();
    if (body && typeof body === 'object') {
      if ('code' in body && typeof (body as { code?: unknown }).code === 'string') {
        code = (body as { code: string }).code;
      }
      if ('message' in body && typeof (body as { message?: unknown }).message === 'string') {
        message = (body as { message: string }).message;
      } else if ('error' in body && typeof (body as { error?: unknown }).error === 'string') {
        message = (body as { error: string }).error;
      }
    }
  } catch {
    // keep fallback
  }
  throw new ApiError(message, res.status, code);
}
