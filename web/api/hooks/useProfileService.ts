"use client";

import { useState, useCallback } from "react";
import {
  authService,
  CreateProfileInput,
  GetProfileResponse,
  ProfileRecord,
  ProfileUser,
  UpdateProfileInput,
} from "../services/profileService";
import { authTokenStore } from "@/api/client/apiClient";
import type { LoginError } from "./useAuthService";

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

function normalizeProfileError(
  err: unknown,
  fallbackMessage: string,
): LoginError {
  const unwrapped = parseJsonIfString(err);

  if (typeof unwrapped === "object" && unwrapped !== null) {
    const candidate = unwrapped as Partial<LoginError>;
    return {
      success: candidate.success ?? false,
      message: cleanMessage(candidate.message, fallbackMessage),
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

function detectUnauthorized(err: unknown, normalized: LoginError): boolean {
  const text = `${
    err instanceof Error ? err.message : ""
  } ${normalized.message ?? ""}`.toLowerCase();

  return (
    text.includes("401") ||
    text.includes("unauthorized") ||
    text.includes("session expired") ||
    text.includes("missing refreshtoken")
  );
}

export function useProfileService() {
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<LoginError | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);

  const applyResponse = useCallback((res: GetProfileResponse | null) => {
    if (!res?.data) return;
    setUser(res.data.user ?? null);
    setProfile(res.data.profile ?? null);
  }, []);

  const handleFailure = useCallback((err: unknown, fallback: string) => {
    const normalized = normalizeProfileError(err, fallback);
    const isUnauth = detectUnauthorized(err, normalized);
    setError(normalized);
    setUnauthorized(isUnauth);
    if (isUnauth) {
      authTokenStore.clearTokens();
    }
  }, []);

  const me = useCallback(async (): Promise<GetProfileResponse | null> => {
    setLoading(true);
    setError(null);
    setUnauthorized(false);
    try {
      const res = await authService.me();
      applyResponse(res);
      return res;
    } catch (err: unknown) {
      handleFailure(err, "Failed to load profile");
      return null;
    } finally {
      setLoading(false);
    }
  }, [applyResponse, handleFailure]);

  const onBoard = useCallback(
    async (body: CreateProfileInput): Promise<GetProfileResponse | null> => {
      setLoading(true);
      setError(null);
      setUnauthorized(false);
      try {
        const res = await authService.onBoard(body);
        applyResponse(res);
        return res;
      } catch (err: unknown) {
        handleFailure(err, "Failed to create profile");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [applyResponse, handleFailure],
  );

  const patch = useCallback(
    async (body: UpdateProfileInput): Promise<GetProfileResponse | null> => {
      setLoading(true);
      setError(null);
      setUnauthorized(false);
      try {
        const res = await authService.patch(body);
        applyResponse(res);
        return res;
      } catch (err: unknown) {
        handleFailure(err, "Failed to update profile");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [applyResponse, handleFailure],
  );

  const put = useCallback(
    async (body: UpdateProfileInput): Promise<GetProfileResponse | null> => {
      setLoading(true);
      setError(null);
      setUnauthorized(false);
      try {
        const res = await authService.put(body);
        applyResponse(res);
        return res;
      } catch (err: unknown) {
        handleFailure(err, "Failed to update profile");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [applyResponse, handleFailure],
  );

  return {
    me,
    onBoard,
    patch,
    put,
    user,
    profile,
    loading,
    error,
    unauthorized,
  };
}
