import { apiClient } from "@/api/client/apiClient";

export type InterviewRoleLevel = "junior" | "intermediate" | "senior";

export interface StartInterviewRequest {
  role: string;
  roleLevel?: InterviewRoleLevel;
  maxQuestions?: number;
}

export interface StartInterviewResponse {
  sessionId: string;
  completed: boolean;
  questionIndex: number;
  maxQuestions: number;
  roleLevel?: InterviewRoleLevel;
  questionText: string;
}

export interface InterviewTurnRequest {
  transcript: string;
}

export interface InterviewTurnResponse {
  completed: boolean;
  transcript: string;
  questionIndex?: number;
  maxQuestions?: number;
  roleLevel?: InterviewRoleLevel;
  questionText?: string;
  totalQuestionsAnswered?: number;
  interviewId?: number | string;
}

export interface CompletedInterviewTurn {
  question_index: number;
  question_text: string;
  user_answer: string;
  asked_at: string;
  answered_at: string;
}

export interface EndInterviewRequest {
  target_role?: string;
  role_level?: InterviewRoleLevel;
  max_questions?: number;
  question_count?: number;
  started_at?: string;
  completed_at?: string;
  turns?: CompletedInterviewTurn[];
  reason?: "completed" | "terminated_fullscreen_exit" | "stopped";
}

export interface EndInterviewResponse {
  completed: boolean;
  alreadySaved?: boolean;
  totalQuestionsAnswered?: number;
  interviewId?: number | string;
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

export const interviewService = {
  async start(body: StartInterviewRequest): Promise<StartInterviewResponse> {
    const payload = {
      role: body.role.trim(),
      roleLevel: body.roleLevel ?? "junior",
      maxQuestions: body.maxQuestions ?? 8,
    };

    const raw = await apiClient.post<unknown>("/api/interview/start", payload);
    return unwrapApiData<StartInterviewResponse>(raw);
  },

  async turn(
    sessionId: string,
    body: InterviewTurnRequest,
  ): Promise<InterviewTurnResponse> {
    const raw = await apiClient.post<unknown>(
      `/api/interview/${sessionId}/turn`,
      { transcript: body.transcript.trim() },
    );
    return unwrapApiData<InterviewTurnResponse>(raw);
  },

  async end(
    body: EndInterviewRequest,
    sessionId: string,
  ): Promise<EndInterviewResponse> {
    const raw = await apiClient.post<unknown>(
      `/api/interview/${sessionId}/end`,
      body,
    );
    return unwrapApiData<EndInterviewResponse>(raw);
  },
};
