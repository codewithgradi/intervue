"use client";

import { useState, useCallback } from "react";
import {
  interviewService,
  StartInterviewRequest,
  InterviewTurnRequest,
  EndInterviewRequest,
} from "@/api/services/interviewService";

export type InterviewPhase =
  | "idle"
  | "starting"
  | "speaking"
  | "listening"
  | "thinking"
  | "submitting"
  | "ended";

export function useInterviewSession() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [phase, setPhase] = useState<InterviewPhase>("idle");
  const [error, setError] = useState<string | null>(null);

  const startSession = useCallback(async (payload: StartInterviewRequest) => {
    setError(null);
    setPhase("starting");
    try {
      const data = await interviewService.start(payload);
      setSessionId(data.sessionId);
      setPhase("idle");
      return data;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to start interview session.";
      setError(message);
      setPhase("idle");
      throw err;
    }
  }, []);

  const sendTurn = useCallback(
    async (activeSessionId: string, payload: InterviewTurnRequest) => {
      setError(null);
      setPhase("thinking");
      try {
        const data = await interviewService.turn(activeSessionId, payload);
        setPhase("idle");
        return data;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to process interview turn.";
        setError(message);
        setPhase("idle");
        throw err;
      }
    },
    [],
  );

  const endSession = useCallback(
    async (payload: EndInterviewRequest, activeSessionId?: string | null) => {
      const targetSessionId = activeSessionId ?? sessionId;
      if (!targetSessionId) {
        setPhase("ended");
        return undefined;
      }

      setError(null);
      setPhase("submitting");
      try {
        const data = await interviewService.end(payload, targetSessionId);
        setPhase("ended");
        return data.interviewId;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to finalize interview session.";
        setError(message);
        setPhase("ended");
        throw err;
      }
    },
    [sessionId],
  );

  const resetSessionState = useCallback(() => {
    setSessionId(null);
    setPhase("idle");
    setError(null);
  }, []);

  return {
    sessionId,
    setSessionId,
    phase,
    setPhase,
    error,
    setError,
    startSession,
    sendTurn,
    endSession,
    resetSessionState,
  };
}
