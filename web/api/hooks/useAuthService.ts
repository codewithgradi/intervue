"use client";

import { useState } from "react";
import Cookies from "js-cookie";
import { authTokenStore } from "@/api/client/apiClient";
import {
  LoginRequest,
  LoginResponse,
  authService,
  RegisterRequest,
} from "../services/authService";

export interface FieldValidationError {
  field: string;
  message: string;
}

export interface LoginError {
  success?: boolean;
  message: string;
  errors?: FieldValidationError[];
}

interface TokenCarrier {
  accessToken?: string;
  refreshToken?: string;
  token?: string;
  data?: TokenCarrier;
  tokens?: TokenCarrier;
}

const COOKIE_OPTIONS: Cookies.CookieAttributes = {
  path: "/",
  sameSite: "lax",
  secure:
    typeof window !== "undefined" && window.location.protocol === "https:",
};

function extractTokens(payload: unknown): {
  accessToken?: string;
  refreshToken?: string;
} {
  let current = payload as TokenCarrier | null | undefined;
  let accessToken: string | undefined;
  let refreshToken: string | undefined;

  while (current && typeof current === "object") {
    accessToken = accessToken ?? current.accessToken ?? current.token;
    refreshToken = refreshToken ?? current.refreshToken;
    current = current.tokens ?? current.data;
  }

  return { accessToken, refreshToken };
}

function saveAuthState(payload: unknown) {
  if (typeof window === "undefined") return;

  const { accessToken, refreshToken } = extractTokens(payload);

  if (accessToken || refreshToken) {
    authTokenStore.setTokens(
      accessToken ?? authTokenStore.getAccessToken(),
      refreshToken ?? authTokenStore.getRefreshToken(),
    );
  }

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

function clearAuthState() {
  if (typeof window === "undefined") return;

  authTokenStore.clearTokens();
  Cookies.remove("jwt", { path: "/" });
  Cookies.remove("accessToken", { path: "/" });
  Cookies.remove("refreshToken", { path: "/" });
}

function parseJsonIfString(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return value;
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
}

function cleanMessage(raw: unknown, fallback: string): string {
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  const parsed = parseJsonIfString(raw);
  if (typeof parsed === "object" && parsed !== null && "message" in parsed) {
    const inner = (parsed as { message?: unknown }).message;
    if (typeof inner === "string" && inner.trim()) return inner;
  }
  if (typeof parsed === "string") return parsed;
  return fallback;
}

function normalizeError(err: unknown, fallbackMessage: string): LoginError {
  const unwrapped = parseJsonIfString(err);

  if (typeof unwrapped === "object" && unwrapped !== null) {
    const candidate = unwrapped as Partial<LoginError>;
    const message = cleanMessage(candidate.message, fallbackMessage);
    return {
      success: candidate.success ?? false,
      message,
      errors: Array.isArray(candidate.errors) ? candidate.errors : undefined,
    };
  }

  if (err instanceof Error) {
    return {
      success: false,
      message: cleanMessage(err.message, fallbackMessage),
    };
  }

  return {
    success: false,
    message: cleanMessage(unwrapped, fallbackMessage),
  };
}

export function useAuthService() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<LoginError | null>(null);

  const login = async (body: LoginRequest): Promise<LoginResponse | null> => {
    setLoading(true);
    setError(null);
    try {
      const user = await authService.login(body);
      saveAuthState(user);
      return user;
    } catch (err: unknown) {
      setError(normalizeError(err, "Login failed"));
      return null;
    } finally {
      setLoading(false);
    }
  };

  const refresh = async (
    refreshToken?: string,
  ): Promise<LoginResponse | null> => {
    const tokenToUse =
      refreshToken ??
      authTokenStore.getRefreshToken() ??
      (typeof window !== "undefined" ? Cookies.get("refreshToken") : undefined);

    if (!tokenToUse) {
      setError({
        success: false,
        message: "Missing refresh token. Please log in again.",
        errors: [
          {
            field: "refreshToken",
            message: "Refresh token is missing or undefined",
          },
        ],
      });
      return null;
    }

    setLoading(true);
    setError(null);
    try {
      const user = await authService.refresh(tokenToUse);
      saveAuthState(user);
      return user;
    } catch (err: unknown) {
      setError(normalizeError(err, "Please log in again"));
      return null;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    setError(null);
    try {
      await authService.logout();
    } catch (err: unknown) {
      setError(normalizeError(err, "Logout failed"));
    } finally {
      clearAuthState();
      setLoading(false);
    }
  };

  const register = async (body: RegisterRequest) => {
    setLoading(true);
    setError(null);
    try {
      const res = await authService.register(body);
      saveAuthState(res);
      return res;
    } catch (err: unknown) {
      setError(normalizeError(err, "Registration failed"));
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    login,
    logout,
    register,
    refresh,
    error,
    loading,
  };
}
