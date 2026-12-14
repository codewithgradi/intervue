import { apiClient } from "@/api/client/apiClient";
import type { InterviewRecord } from "@/types/interview";

export interface TurnFeedbackResult {
  turnId: number;
  interviewId: number;
  questionIndex: number;
  score: number;
  feedback: string;
  alreadyEvaluated?: boolean;
}

export interface OverallFeedbackResult {
  interviewId: number;
  overallScore: number;
  overallFeedback: string;
  totalTurnsEvaluated: number;
  alreadyEvaluated?: boolean;
}

function unwrapApiData<T>(raw: unknown): T {
  if (raw && typeof raw === "object" && "data" in raw) {
    const wrapped = raw as { data?: T };
    if (wrapped.data !== undefined) {
      return wrapped.data;
    }
  }
  return raw as T;
}

export const feedbackService = {
  async getInterviewWithTurns(
    interviewId: number | string,
  ): Promise<InterviewRecord> {
    const raw = await apiClient.get<unknown>(
      `/api/feedback/${Number(interviewId)}`,
    );
    return unwrapApiData<InterviewRecord>(raw);
  },

  async generateTurnFeedback(
    interviewId: number | string,
    turnId: number | string,
  ): Promise<TurnFeedbackResult> {
    const raw = await apiClient.post<unknown>(
      `/api/feedback/${Number(interviewId)}/turns/${Number(turnId)}/feedback`,
      {},
    );
    return unwrapApiData<TurnFeedbackResult>(raw);
  },

  async generateOverallFeedback(
    interviewId: number | string,
  ): Promise<OverallFeedbackResult> {
    const raw = await apiClient.post<unknown>(
      `/api/feedback/${Number(interviewId)}/overall-feedback`,
      {},
    );
    return unwrapApiData<OverallFeedbackResult>(raw);
  },
};
