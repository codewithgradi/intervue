"use client";

import { useState, useCallback } from "react";
import { authTokenStore } from "@/api/client/apiClient";
import {
  interviewService,
  type EndInterviewRequest,
  type EndInterviewResponse,
  type GetAllInterviewsParams,
  type GetAllInterviewsResponse,
  type GetSingleInterviewResponse,
  type InterviewRecord,
  type InterviewsPagination,
  type InterviewTurnRequest,
  type InterviewTurnResponse,
  type StartInterviewRequest,
  type StartInterviewResponse,
} from "../services/interviewService";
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

function normalizeInterviewError(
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
    text.includes("missing refreshtoken") ||
    text.includes("access denied")
  );
}

export function useInterviewService() {
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [pagination, setPagination] = useState<InterviewsPagination | null>(
    null,
  );
  const [selectedInterview, setSelectedInterview] =
    useState<InterviewRecord | null>(null);
  const [session, setSession] = useState<StartInterviewResponse | null>(null);
  const [lastTurn, setLastTurn] = useState<InterviewTurnResponse | null>(null);
  const [endResult, setEndResult] = useState<EndInterviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingOne, setLoadingOne] = useState(false);
  const [error, setError] = useState<LoginError | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);

  const handleFailure = useCallback((err: unknown, fallback: string) => {
    const normalized = normalizeInterviewError(err, fallback);
    const isUnauth = detectUnauthorized(err, normalized);
    setError(normalized);
    setUnauthorized(isUnauth);
    if (isUnauth) {
      authTokenStore.clearTokens();
    }
  }, []);

  const start = useCallback(
    async (
      body: StartInterviewRequest,
    ): Promise<StartInterviewResponse | null> => {
      setLoading(true);
      setError(null);
      setUnauthorized(false);
      try {
        const res = await interviewService.start(body);
        setSession(res);
        setLastTurn(null);
        setEndResult(null);
        return res;
      } catch (err: unknown) {
        handleFailure(err, "Failed to start interview");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [handleFailure],
  );

  const turn = useCallback(
    async (
      sessionId: string,
      body: InterviewTurnRequest,
    ): Promise<InterviewTurnResponse | null> => {
      setLoading(true);
      setError(null);
      setUnauthorized(false);
      try {
        const res = await interviewService.turn(sessionId, body);
        setLastTurn(res);
        return res;
      } catch (err: unknown) {
        handleFailure(err, "Failed to submit interview answer");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [handleFailure],
  );

  const end = useCallback(
    async (
      body: EndInterviewRequest,
      sessionId: string,
    ): Promise<EndInterviewResponse | null> => {
      setLoading(true);
      setError(null);
      setUnauthorized(false);
      try {
        const res = await interviewService.end(body, sessionId);
        setEndResult(res);
        return res;
      } catch (err: unknown) {
        handleFailure(err, "Failed to end interview");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [handleFailure],
  );

  const getAll = useCallback(
    async (
      params: GetAllInterviewsParams = { page: 1, limit: 5 },
    ): Promise<GetAllInterviewsResponse | null> => {
      setLoading(true);
      setError(null);
      setUnauthorized(false);
      try {
        const res = await interviewService.getAll(params);
        setInterviews(Array.isArray(res?.interviews) ? res.interviews : []);
        setPagination(res?.pagination ?? null);
        return res;
      } catch (err: unknown) {
        handleFailure(err, "Failed to load interviews");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [handleFailure],
  );

  const getOne = useCallback(
    async (
      sessionId: number | string,
    ): Promise<GetSingleInterviewResponse | null> => {
      setLoadingOne(true);
      setError(null);
      setUnauthorized(false);
      try {
        const res = await interviewService.getOne(sessionId);
        setSelectedInterview(res?.interview ?? null);
        return res;
      } catch (err: unknown) {
        handleFailure(err, "Failed to load interview session");
        return null;
      } finally {
        setLoadingOne(false);
      }
    },
    [handleFailure],
  );

  return {
    start,
    turn,
    end,
    getAll,
    getOne,
    session,
    lastTurn,
    endResult,
    interviews,
    pagination,
    selectedInterview,
    loading,
    loadingOne,
    error,
    unauthorized,
  };
}
