"use client";

import { useState, useCallback } from "react";
import {
  feedbackService,
  type TurnFeedbackResult,
  type OverallFeedbackResult,
} from "@/api/services/feedbackService";
import type { InterviewRecord } from "@/types/interview";

export function useFeedback() {
  const [interviewData, setInterviewData] = useState<InterviewRecord | null>(
    null,
  );
  const [turnFeedbackData, setTurnFeedbackData] =
    useState<TurnFeedbackResult | null>(null);
  const [overallFeedbackData, setOverallFeedbackData] =
    useState<OverallFeedbackResult | null>(null);
  const [loadingInterview, setLoadingInterview] = useState(false);
  const [loadingTurn, setLoadingTurn] = useState(false);
  const [loadingOverall, setLoadingOverall] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchInterview = useCallback(async (interviewId: number | string) => {
    setError(null);
    setLoadingInterview(true);
    try {
      const result = await feedbackService.getInterviewWithTurns(interviewId);
      setInterviewData(result);
      return result;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load interview session.";
      setError(message);
      throw err;
    } finally {
      setLoadingInterview(false);
    }
  }, []);

  const evaluateTurn = useCallback(
    async (interviewId: number | string, turnId: number | string) => {
      setError(null);
      setLoadingTurn(true);
      try {
        const result = await feedbackService.generateTurnFeedback(
          interviewId,
          turnId,
        );
        setTurnFeedbackData(result);
        return result;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to generate turn feedback.";
        setError(message);
        throw err;
      } finally {
        setLoadingTurn(false);
      }
    },
    [],
  );

  const evaluateOverall = useCallback(async (interviewId: number | string) => {
    setError(null);
    setLoadingOverall(true);
    try {
      const result = await feedbackService.generateOverallFeedback(interviewId);
      setOverallFeedbackData(result);
      return result;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to generate overall feedback.";
      setError(message);
      throw err;
    } finally {
      setLoadingOverall(false);
    }
  }, []);

  return {
    interviewData,
    turnFeedbackData,
    overallFeedbackData,
    loadingInterview,
    loadingTurn,
    loadingOverall,
    error,
    setError,
    fetchInterview,
    evaluateTurn,
    evaluateOverall,
  };
}
