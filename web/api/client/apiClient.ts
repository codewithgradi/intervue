// src/lib/apiClient.ts
import Cookies from "js-cookie";

function normalizeBaseUrl(rawUrl?: string): string {
  const trimmed = (rawUrl ?? "").trim();
  if (!trimmed) return "";
  return trimmed.replace(/\/+$/, "");
}

export const API_BASE_URL: string =
  process.env.NODE_ENV === "development"
    ? normalizeBaseUrl(process.env.NEXT_PUBLIC_DEVELOPMENT_URL) ||
      "http://localhost:9000"
    : normalizeBaseUrl(process.env.NEXT_PUBLIC_PRODUCTION_URL);

const ACCESS_TOKEN_KEY = "intervue_access_token";
const REFRESH_TOKEN_KEY = "intervue_refresh_token";
const TOKEN_COOKIE_NAMES = [
  "jwt",
  "accessToken",
  "access_token",
  "token",
  "authToken",
];
const REFRESH_COOKIE_NAMES = ["refreshToken", "refresh_token"];

const COOKIE_OPTIONS: Cookies.CookieAttributes = {
  path: "/",
  sameSite: "lax",
  secure:
    typeof window !== "undefined" && window.location.protocol === "https:",
};

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;

function safeGetStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (value) {
      window.sessionStorage.setItem(key, value);
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore storage restrictions
  }
}

function syncCookies(
  accessToken: string | null,
  refreshToken?: string | null,
): void {
  if (typeof window === "undefined") return;

  if (accessToken) {
    Cookies.set("jwt", accessToken, { ...COOKIE_OPTIONS, expires: 1 });
    Cookies.set("accessToken", accessToken, { ...COOKIE_OPTIONS, expires: 1 });
  }

  if (refreshToken) {
    Cookies.set("refreshToken", refreshToken, {
      ...COOKIE_OPTIONS,
      expires: 7,
    });
  }
}

export const authTokenStore = {
  setTokens(accessToken: string | null, refreshToken?: string | null): void {
    memoryAccessToken = accessToken;
    safeSetStorage(ACCESS_TOKEN_KEY, accessToken);

    if (refreshToken !== undefined) {
      memoryRefreshToken = refreshToken;
      safeSetStorage(REFRESH_TOKEN_KEY, refreshToken);
    }

    syncCookies(
      accessToken,
      refreshToken !== undefined ? refreshToken : memoryRefreshToken,
    );
  },

  getAccessToken(): string | null {
    if (memoryAccessToken) return memoryAccessToken;

    const stored = safeGetStorage(ACCESS_TOKEN_KEY);
    if (stored) {
      memoryAccessToken = stored;
      return stored;
    }

    if (typeof window === "undefined") return null;
    for (const name of TOKEN_COOKIE_NAMES) {
      const fromCookie = Cookies.get(name);
      if (fromCookie) {
        memoryAccessToken = fromCookie;
        return fromCookie;
      }
    }

    return null;
  },

  getRefreshToken(): string | null {
    if (memoryRefreshToken) return memoryRefreshToken;

    const stored = safeGetStorage(REFRESH_TOKEN_KEY);
    if (stored) {
      memoryRefreshToken = stored;
      return stored;
    }

    if (typeof window === "undefined") return null;
    for (const name of REFRESH_COOKIE_NAMES) {
      const fromCookie = Cookies.get(name);
      if (fromCookie) {
        memoryRefreshToken = fromCookie;
        return fromCookie;
      }
    }

    return null;
  },

  clearTokens(): void {
    memoryAccessToken = null;
    memoryRefreshToken = null;
    safeSetStorage(ACCESS_TOKEN_KEY, null);
    safeSetStorage(REFRESH_TOKEN_KEY, null);

    if (typeof window === "undefined") return;
    for (const name of [...TOKEN_COOKIE_NAMES, ...REFRESH_COOKIE_NAMES]) {
      Cookies.remove(name, { path: "/" });
    }
  },
};

function buildUrl(endpoint: string): string {
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${cleanEndpoint}`;
}

function isAuthEndpoint(endpoint: string): boolean {
  return (
    endpoint.includes("/auth/login") ||
    endpoint.includes("/auth/refresh") ||
    endpoint.includes("/auth/register")
  );
}

function buildHeaders(
  customHeaders?: HeadersInit,
  includeAuth = true,
  forceFreshToken = false,
): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (customHeaders) {
    new Headers(customHeaders).forEach((value, key) => {
      headers[key] = value;
    });
  }

  if (includeAuth) {
    const token = authTokenStore.getAccessToken();
    if (token && (forceFreshToken || !headers.Authorization)) {
      headers.Authorization = `Bearer ${token}`;
    } else if (!token && forceFreshToken) {
      delete headers.Authorization;
    }
  }

  return headers;
}

async function parseBody<T>(response: Response): Promise<T | null> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}

function extractErrorMessage(data: unknown, fallback: string): string {
  if (typeof data === "string" && data.trim()) return data.trim();
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (typeof record.message === "string" && record.message.trim()) {
      return record.message.trim();
    }
    if (typeof record.error === "string" && record.error.trim()) {
      return record.error.trim();
    }
    if (record.data && typeof record.data === "object") {
      const nested = record.data as Record<string, unknown>;
      if (typeof nested.message === "string" && nested.message.trim()) {
        return nested.message.trim();
      }
    }
  }
  return fallback;
}

function extractRefreshedTokens(payload: unknown): {
  accessToken: string | null;
  refreshToken?: string;
} {
  const queue: unknown[] = [payload];
  let accessToken: string | null = null;
  let refreshToken: string | undefined;

  while (queue.length > 0) {
    const item = queue.shift();
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;

    if (!accessToken) {
      if (typeof record.accessToken === "string" && record.accessToken) {
        accessToken = record.accessToken;
      } else if (typeof record.token === "string" && record.token) {
        accessToken = record.token;
      }
    }

    if (!refreshToken) {
      if (typeof record.refreshToken === "string" && record.refreshToken) {
        refreshToken = record.refreshToken;
      } else if (
        typeof record.refresh_token === "string" &&
        record.refresh_token
      ) {
        refreshToken = record.refresh_token;
      }
    }

    for (const key of ["data", "tokens", "user", "session"]) {
      if (record[key] && typeof record[key] === "object") {
        queue.push(record[key]);
      }
    }
  }

  return { accessToken, refreshToken };
}

let activeRefreshPromise: Promise<string> | null = null;

async function refreshAccessToken(refreshToken: string): Promise<string> {
  const refreshUrl = buildUrl("/api/auth/refresh");

  const refreshResponse = await fetch(refreshUrl, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ refreshToken }),
  });

  const refreshData = await parseBody<Record<string, unknown>>(refreshResponse);

  if (!refreshResponse.ok) {
    throw new Error(
      extractErrorMessage(
        refreshData,
        `Token refresh failed (${refreshResponse.status})`,
      ),
    );
  }

  const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
    extractRefreshedTokens(refreshData);

  if (!newAccessToken) {
    throw new Error("Refresh response did not include an access token");
  }

  authTokenStore.setTokens(newAccessToken, newRefreshToken ?? refreshToken);
  return newAccessToken;
}

async function runSingleRefresh(refreshToken: string): Promise<string> {
  if (!activeRefreshPromise) {
    activeRefreshPromise = refreshAccessToken(refreshToken).finally(() => {
      activeRefreshPromise = null;
    });
  }
  return activeRefreshPromise;
}

async function executeRequest<T>(
  endpoint: string,
  init: RequestInit,
  hasRetried = false,
): Promise<T> {
  const url = buildUrl(endpoint);
  const isAuthRoute = isAuthEndpoint(endpoint);
  const headers = buildHeaders(
    init.headers,
    !endpoint.includes("/auth/refresh"),
    hasRetried,
  );

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      credentials: "include",
      headers,
    });
  } catch (networkErr) {
    throw new Error(
      networkErr instanceof Error
        ? `Network error calling ${url}: ${networkErr.message}`
        : `Network error calling ${url}`,
    );
  }

  if (response.status === 401 && !hasRetried && !isAuthRoute) {
    if (typeof window === "undefined") {
      throw new Error("Unauthorized request on server");
    }

    const currentAccessToken = authTokenStore.getAccessToken();
    const currentRefreshToken = authTokenStore.getRefreshToken();

    if (currentAccessToken && currentRefreshToken) {
      try {
        await runSingleRefresh(currentRefreshToken);
        return executeRequest<T>(endpoint, init, true);
      } catch (err) {
        authTokenStore.clearTokens();
        throw err instanceof Error
          ? new Error(`Session expired (${err.message}). Please log in again.`)
          : new Error("Session expired. Please log in again.");
      }
    }

    authTokenStore.clearTokens();
    throw new Error("Unauthorized: missing access or refresh token.");
  }

  const parsed = await parseBody<T>(response);

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        parsed,
        `Request failed (${response.status} ${response.statusText})`,
      ),
    );
  }

  return parsed as T;
}

export const apiClient = {
  get<T>(endpoint: string, headers?: HeadersInit): Promise<T> {
    return executeRequest<T>(endpoint, { method: "GET", headers });
  },

  post<T>(endpoint: string, data?: unknown, headers?: HeadersInit): Promise<T> {
    return executeRequest<T>(endpoint, {
      method: "POST",
      headers,
      body: data !== undefined ? JSON.stringify(data) : undefined,
    });
  },

  put<T>(endpoint: string, data?: unknown, headers?: HeadersInit): Promise<T> {
    return executeRequest<T>(endpoint, {
      method: "PUT",
      headers,
      body: data !== undefined ? JSON.stringify(data) : undefined,
    });
  },

  patch<T>(
    endpoint: string,
    data?: unknown,
    headers?: HeadersInit,
  ): Promise<T> {
    return executeRequest<T>(endpoint, {
      method: "PATCH",
      headers,
      body: data !== undefined ? JSON.stringify(data) : undefined,
    });
  },

  delete<T>(endpoint: string, headers?: HeadersInit): Promise<T> {
    return executeRequest<T>(endpoint, { method: "DELETE", headers });
  },
};
