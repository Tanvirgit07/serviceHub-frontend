/* eslint-disable @typescript-eslint/no-explicit-any */
import { getSession, signOut } from "next-auth/react";

const BASE_URL =
  process.env.NEXT_PUBLIC_BACKEND_API_URL || "http://localhost:5000/api/v1";

export const API_BASE_URL = BASE_URL;

interface RequestOptions extends RequestInit {
  data?: unknown;
}

// Token cache in-memory for quick access
let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

// Function to silently refresh access token via backend
async function refreshAuthToken(): Promise<string | null> {
  try {
    const session = await getSession();
    const refreshToken = (session?.user as any)?.refreshToken;

    if (!refreshToken) return null;

    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    const result = await res.json();

    if (!res.ok || !result?.data?.accessToken) {
      return null;
    }

    inMemoryAccessToken = result.data.accessToken;
    return result.data.accessToken;
  } catch {
    return null;
  } finally {
    refreshPromise = null;
  }
}

/** For streaming (SSE) calls that cannot go through `request`: the current access token (refreshed once when `fresh` is set). */
export async function getAccessToken(fresh = false): Promise<string | null> {
  if (fresh) {
    refreshPromise ??= refreshAuthToken();
    return (await refreshPromise) ?? null;
  }
  if (!inMemoryAccessToken) {
    const session = await getSession();
    inMemoryAccessToken = (session?.user as any)?.accessToken || null;
  }
  return inMemoryAccessToken;
}

/** Returns the whole `{ success, message, data, meta }` envelope (for paginated lists that need `meta`). */
export async function apiClientEnvelope<T, M = Record<string, unknown>>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<{ data: T; meta?: M; message?: string }> {
  return request<{ data: T; meta?: M; message?: string }>(endpoint, options, true);
}

/** GET returning the raw response body as text (e.g. the HTML receipt). Same auth/refresh handling and error shape. */
export async function apiClientText(endpoint: string, options: RequestOptions = {}): Promise<string> {
  return request<string>(endpoint, options, false, true);
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  return request<T>(endpoint, options, false);
}

async function request<T>(
  endpoint: string,
  options: RequestOptions,
  envelope: boolean,
  asText = false
): Promise<T> {
  const { data, headers, ...rest } = options;

  // 1. Get Access Token (from memory or session)
  if (!inMemoryAccessToken) {
    const session = await getSession();
    inMemoryAccessToken = (session?.user as any)?.accessToken || null;
  }

  // 2. Setup Headers
  const reqHeaders: Record<string, string> = {
    ...(asText ? {} : { "Content-Type": "application/json" }),
    ...(headers as Record<string, string>),
  };

  if (inMemoryAccessToken) {
    reqHeaders["Authorization"] = `Bearer ${inMemoryAccessToken}`;
  }

  const config: RequestInit = {
    ...rest,
    headers: reqHeaders,
  };

  if (data !== undefined) {
    config.body = JSON.stringify(data);
  }

  // 3. Send Request
  let res = await fetch(`${BASE_URL}${endpoint}`, config);

  // 4. Handle 401 Unauthorized (Silent Token Refresh & Auto Retry)
  if (res.status === 401 && !endpoint.includes("/auth/")) {
    if (!refreshPromise) {
      refreshPromise = refreshAuthToken();
    }

    const newAccessToken = await refreshPromise;

    if (newAccessToken) {
      // Retry original request with new token
      reqHeaders["Authorization"] = `Bearer ${newAccessToken}`;
      config.headers = reqHeaders;
      res = await fetch(`${BASE_URL}${endpoint}`, config);
    } else {
      // Refresh token also expired -> log out
      inMemoryAccessToken = null;
      if (typeof window !== "undefined") {
        signOut({ callbackUrl: "/signin" });
      }
      throw new Error("Session expired. Please sign in again.");
    }
  }

  if (asText && res.ok) return (await res.text()) as T;
  const responseData = await res.json().catch(() => null);

  if (
    !res.ok ||
    responseData?.status === false ||
    responseData?.success === false
  ) {
    const err = new Error(responseData?.message || "Something went wrong!") as Error & { status?: number; code?: string };
    err.status = res.status;
    err.code = responseData?.code;
    throw err;
  }

  return (envelope ? responseData : responseData?.data) as T;
}
