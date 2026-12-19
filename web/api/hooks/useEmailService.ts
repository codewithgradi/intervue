"use client";

import { useState, useCallback } from "react";
import { emailVerificationService } from "@/api/services/emailVerification";
import type { LoginError } from "@/api/hooks/useAuthService";

function toLoginError(err: unknown): LoginError {
  if (typeof err === "object" && err !== null) {
    const record = err as Record<string, unknown>;
    return {
      message:
        typeof record.message === "string"
          ? record.message
          : "Something went wrong. Please try again.",
      errors:
        typeof record.errors === "object" && record.errors !== null
          ? (record.errors as LoginError["errors"])
          : undefined,
    };
  }
  return { message: "Something went wrong. Please try again." };
}

export function useEmailVerificationService() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<LoginError | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const sendVerificationEmail = useCallback(async () => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await emailVerificationService.sendVerificationEmail();
      setMessage(res.message);
      return res;
    } catch (err) {
      const normalized = toLoginError(err);
      setError(normalized);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const verifyEmail = useCallback(async (email: string, token: string) => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await emailVerificationService.verifyEmail(email, token);
      setMessage(res.message);
      return res;
    } catch (err) {
      const normalized = toLoginError(err);
      setError(normalized);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    sendVerificationEmail,
    verifyEmail,
    loading,
    error,
    message,
  };
}
