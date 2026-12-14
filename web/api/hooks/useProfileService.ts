"use client";

import { useState, useCallback } from "react";
import {
  authService,
  CreateProfileInput,
  GetProfileResponse,
  ProfileRecord,
  UpdateProfileInput,
} from "../services/profileService"; 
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

export function useProfileService() {
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<LoginError | null>(null);

  const me = useCallback(async (): Promise<GetProfileResponse | null> => {
    setLoading(true);
    setError(null);
    try {
      const res = await authService.me();
      setProfile(res?.data?.profile ?? null);
      return res;
    } catch (err: unknown) {
      setError(normalizeProfileError(err, "Failed to load profile"));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const onBoard = useCallback(
    async (body: CreateProfileInput): Promise<GetProfileResponse | null> => {
      setLoading(true);
      setError(null);
      try {
        const res = await authService.onBoard(body);
        setProfile(res?.data?.profile ?? null);
        return res;
      } catch (err: unknown) {
        setError(normalizeProfileError(err, "Failed to create profile"));
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const patch = useCallback(
    async (body: UpdateProfileInput): Promise<GetProfileResponse | null> => {
      setLoading(true);
      setError(null);
      try {
        const res = await authService.patch(body);
        setProfile(res?.data?.profile ?? null);
        return res;
      } catch (err: unknown) {
        setError(normalizeProfileError(err, "Failed to update profile"));
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const put = useCallback(
    async (body: UpdateProfileInput): Promise<GetProfileResponse | null> => {
      setLoading(true);
      setError(null);
      try {
        const res = await authService.put(body);
        setProfile(res?.data?.profile ?? null);
        return res;
      } catch (err: unknown) {
        setError(normalizeProfileError(err, "Failed to update profile"));
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return {
    me,
    onBoard,
    patch,
    put,
    profile,
    loading,
    error,
  };
}
