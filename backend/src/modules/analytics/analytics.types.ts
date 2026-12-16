export type AnalyticsRange = "7d" | "30d" | "90d" | "all";

export interface AnalyticsQuery {
  range?: AnalyticsRange;
}

export interface RolePerformance {
  targetRole: string;
  interviewCount: number;
  averageScore: number | null;
}

export interface InterviewTrendPoint {
  date: string; // YYYY-MM-DD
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

export interface AnalyticsAccountRecord {
  name: string;
  email: string;
  role: string | null;
  subscription: string | null;
  targetRole: string | null;
  experienceYears: number | null;
  activeSessions: number;
}

export interface AnalyticsInterviewRecord {
  id: number;
  targetRole: string;
  status: string;
  overallScore: number | null;
  createdAt: Date;
}

export interface AnalyticsTurnRecord {
  score: number | null;
}

export interface AnalyticsRepository {
  getAccountSummary(
    userId: number,
    now: Date,
  ): Promise<AnalyticsAccountRecord | null>;
  getInterviews(
    userId: number,
    startDate?: Date,
  ): Promise<AnalyticsInterviewRecord[]>;
  getTurnsForInterviews(interviewIds: number[]): Promise<AnalyticsTurnRecord[]>;
}
