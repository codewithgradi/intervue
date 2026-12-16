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

export interface InterviewRecord {
  id: number;
  userId: number;
  role?: string | null;
  targetRole?: string | null;
  roleLevel?: InterviewRoleLevel | string | null;
  status?: string | null;
  score?: number | null;
  overallScore?: number | null;
  questionCount?: number | null;
  maxQuestions?: number | null;
  startedAt?: string | null;
  completedAt?: string | null;
  summary?: string | null;
  feedback?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface InterviewsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface GetAllInterviewsParams {
  page?: number;
  limit?: number;
}

export interface GetAllInterviewsResponse {
  success?: boolean;
  message?: string;
  interviews: InterviewRecord[];
  pagination?: InterviewsPagination;
}

export interface GetSingleInterviewResponse {
  success?: boolean;
  message?: string;
  interview: InterviewRecord;
}

function unwrapApiData<T>(raw: unknown): T {
  if (raw && typeof raw === "object" && "data" in raw) {
    const wrapped = raw as { data?: T };
    if (wrapped.data !== undefined && wrapped.data !== null) {
      return wrapped.data;
    }
  }
  return raw as T;
}

function buildInterviewsQuery(params: GetAllInterviewsParams = {}): string {
  const searchParams = new URLSearchParams();

  if (typeof params.page === "number" && Number.isFinite(params.page)) {
    searchParams.set("page", String(Math.max(1, Math.trunc(params.page))));
  }

  if (typeof params.limit === "number" && Number.isFinite(params.limit)) {
    searchParams.set("limit", String(Math.max(1, Math.trunc(params.limit))));
  }

  const queryString = searchParams.toString();
  return queryString ? `/api/interview?${queryString}` : "/api/interview";
}

function extractStringField(
  sources: Array<Record<string, unknown> | null | undefined>,
  keys: string[],
): string | null {
  for (const src of sources) {
    if (!src || typeof src !== "object") continue;
    for (const key of keys) {
      const val = src[key];
      if (typeof val === "string" && val.trim().length > 0) {
        return val.trim();
      }
    }
  }
  return null;
}

function extractNumberField(
  sources: Array<Record<string, unknown> | null | undefined>,
  keys: string[],
): number | null {
  for (const src of sources) {
    if (!src || typeof src !== "object") continue;
    for (const key of keys) {
      const val = src[key];
      if (typeof val === "number" && Number.isFinite(val)) {
        return val;
      }
    }
  }
  return null;
}

function normalizeInterviewRecord(
  rawItem: unknown,
  parentRecord?: Record<string, unknown>,
): InterviewRecord {
  const rec =
    rawItem && typeof rawItem === "object"
      ? (rawItem as Record<string, unknown>)
      : {};

  const sources = [rec, parentRecord];

  const overallScore = extractNumberField(sources, [
    "overallScore",
    "overall_score",
    "score",
  ]);

  const summary = extractStringField(sources, [
    "summary",
    "feedback",
    "evaluationSummary",
    "evaluation_summary",
  ]);

  const questionCount = extractNumberField(sources, [
    "questionCount",
    "question_count",
  ]);

  const maxQuestions = extractNumberField(sources, [
    "maxQuestions",
    "max_questions",
  ]);

  const startedAt = extractStringField(sources, ["startedAt", "started_at"]);
  const completedAt = extractStringField(sources, [
    "completedAt",
    "completed_at",
  ]);
  const targetRole = extractStringField(sources, [
    "targetRole",
    "target_role",
    "role",
  ]);
  const createdAt =
    extractStringField(sources, ["createdAt", "created_at"]) ??
    new Date().toISOString();

  return {
    ...(rec as unknown as InterviewRecord),
    overallScore,
    summary,
    questionCount,
    maxQuestions,
    startedAt,
    completedAt,
    targetRole,
    createdAt,
  };
}

function normalizeAllInterviewsPayload(
  raw: unknown,
  fallbackPage: number,
  fallbackLimit: number,
): GetAllInterviewsResponse {
  const record =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const nested =
    record.data && typeof record.data === "object"
      ? (record.data as Record<string, unknown>)
      : record;

  const rawList = Array.isArray(nested.interviews)
    ? nested.interviews
    : Array.isArray(record.interviews)
      ? record.interviews
      : [];

  const list = rawList.map((item) =>
    normalizeInterviewRecord(item, nested ?? record),
  );

  const paginationSource =
    nested.pagination && typeof nested.pagination === "object"
      ? (nested.pagination as Partial<InterviewsPagination>)
      : record.pagination && typeof record.pagination === "object"
        ? (record.pagination as Partial<InterviewsPagination>)
        : undefined;

  const total =
    typeof paginationSource?.total === "number"
      ? paginationSource.total
      : list.length;
  const limit =
    typeof paginationSource?.limit === "number"
      ? paginationSource.limit
      : fallbackLimit;
  const page =
    typeof paginationSource?.page === "number"
      ? paginationSource.page
      : fallbackPage;
  const totalPages =
    typeof paginationSource?.totalPages === "number"
      ? paginationSource.totalPages
      : Math.max(1, Math.ceil(total / Math.max(1, limit)));

  return {
    success: typeof record.success === "boolean" ? record.success : true,
    message: typeof record.message === "string" ? record.message : undefined,
    interviews: list,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage:
        typeof paginationSource?.hasNextPage === "boolean"
          ? paginationSource.hasNextPage
          : page < totalPages,
      hasPreviousPage:
        typeof paginationSource?.hasPreviousPage === "boolean"
          ? paginationSource.hasPreviousPage
          : page > 1,
    },
  };
}

function normalizeSingleInterviewPayload(
  raw: unknown,
): GetSingleInterviewResponse {
  const record =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const nested =
    record.data && typeof record.data === "object"
      ? (record.data as Record<string, unknown>)
      : undefined;

  const rawInterview =
    nested?.interview ??
    record.interview ??
    (nested && "id" in nested ? nested : record);

  return {
    success: typeof record.success === "boolean" ? record.success : true,
    message: typeof record.message === "string" ? record.message : undefined,
    interview: normalizeInterviewRecord(rawInterview, nested ?? record),
  };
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

  async getAll(
    params: GetAllInterviewsParams = {},
  ): Promise<GetAllInterviewsResponse> {
    const page =
      typeof params.page === "number" && Number.isFinite(params.page)
        ? Math.max(1, Math.trunc(params.page))
        : 1;
    const limit =
      typeof params.limit === "number" && Number.isFinite(params.limit)
        ? Math.max(1, Math.trunc(params.limit))
        : 5;

    const raw = await apiClient.get<unknown>(
      buildInterviewsQuery({ page, limit }),
    );
    return normalizeAllInterviewsPayload(raw, page, limit);
  },

  async getOne(
    sessionId: number | string,
  ): Promise<GetSingleInterviewResponse> {
    const cleanId = encodeURIComponent(String(sessionId).trim());
    const raw = await apiClient.get<unknown>(`/api/interview/${cleanId}`);
    return normalizeSingleInterviewPayload(raw);
  },
};
