import { apiClient } from "@/api/client/apiClient";

export type AnalyticsRange = "7d" | "30d" | "90d" | "all";

export interface RolePerformance {
  targetRole: string;
  interviewCount: number;
  averageScore: number | null;
}

export interface InterviewTrendPoint {
  date: string;
  interviews: number;
  averageScore: number | null;
}

export interface AnalyticsOverview {
  userId: number;
  range: AnalyticsRange;
  account: {
    name: string;
    email: string;
    role: string | null;
    subscription: string | null;
    targetRole: string | null;
    experienceYears: number | null;
    activeSessions: number;
  };
  interviews: {
    total: number;
    completed: number;
    inProgress: number;
    completionRate: number;
    averageOverallScore: number | null;
    bestOverallScore: number | null;
  };
  turns: {
    totalAnswered: number;
    averageTurnScore: number | null;
  };
  byTargetRole: RolePerformance[];
  trend: InterviewTrendPoint[];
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

export const analyticsService = {
  async getOverview(
    range: AnalyticsRange = "30d",
    signal?: AbortSignal,
  ): Promise<AnalyticsOverview> {
    if (signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }

    const query = new URLSearchParams({ range }).toString();
    const raw = await apiClient.get<unknown>(
      `/api/analytics/overview?${query}`,
    );

    if (signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }

    return unwrapApiData<AnalyticsOverview>(raw);
  },
};
