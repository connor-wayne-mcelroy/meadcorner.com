import { apiUrl } from '@/runtime';
import { hc } from 'hono/client';
import { router } from 'expo-router';
import { auth } from '@/firebaseConfig';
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
} from '@meadcorner/api/app-type';

// The signed-in user's Authorization header, or none. If the token call fails
// (deleted account, expired refresh, etc.) the request goes unauthenticated
// and the 401/403 sends the user to sign-in, matching the axios client's
// behavior.
export async function authHeaders(): Promise<Record<string, string>> {
  const currentUser = auth.currentUser;
  if (!currentUser) return {};
  try {
    return { Authorization: `Bearer ${await currentUser.getIdToken()}` };
  } catch {
    return {};
  }
}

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

// What authedFetch does on a 401/403. Exported for requests that don't go
// through fetch (file downloads).
export function handleAuthFailure(status: number): void {
  if (status === 401 || status === 403) {
    router.replace('/sign-in');
  }
}

const authedFetch: typeof fetch = async (input, init) => {
  const headers = new Headers(init?.headers);
  for (const [name, value] of Object.entries(await authHeaders())) headers.set(name, value);

  const res = await fetch(input, { ...init, headers });
  handleAuthFailure(res.status);
  return res;
};

const baseUrl = apiUrl;
const opts = { fetch: authedFetch };

export const unitsClient = hc<UnitsType>(`${baseUrl}/units`, opts);
export const carbonationTypesClient = hc<CarbonationTypesType>(`${baseUrl}/carbonation-types`, opts);
export const ingredientCategoriesClient = hc<IngredientCategoriesType>(`${baseUrl}/ingredient-categories`, opts);
export const ingredientsClient = hc<IngredientsType>(`${baseUrl}/ingredients`, opts);
export const insightsClient = hc<InsightsType>(`${baseUrl}/insights`, opts);
export const usersClient = hc<UsersType>(`${baseUrl}/users`, opts);
export const tagsClient = hc<TagsType>(`${baseUrl}/tags`, opts);
export const batchesClient = hc<BatchesType>(`${baseUrl}/batches`, opts);
export const hydrometersClient = hc<HydrometersType>(`${baseUrl}/hydrometers`, opts);

// Public routes are accessible without sign-in. We still attach the Firebase
// token when available (the /public/batches/:id/view endpoint uses it to skip
// counting self-views), but we do NOT redirect to sign-in on 401/403.
const softAuthedFetch: typeof fetch = async (input, init) => {
  const headers = new Headers(init?.headers);
  const currentUser = auth.currentUser;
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
