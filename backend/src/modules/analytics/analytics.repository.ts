import { db } from "../../prisma/db";
import type {
  AnalyticsAccountRecord,
  AnalyticsInterviewRecord,
  AnalyticsRepository,
  AnalyticsTurnRecord,
} from "./analytics.types";

export class PrismaAnalyticsRepository implements AnalyticsRepository {
  public async getAccountSummary(
    userId: number,
    now: Date,
  ): Promise<AnalyticsAccountRecord | null> {
    const user = await db.orm.public.User.where({ id: userId }).first();
    if (!user) {
      return null;
    }

    const [profile, activeTokens] = await Promise.all([
      db.orm.public.Profile.where({ userId }).first(),
      db.orm.public.RefreshToken.where({ userId }).all(),
    ]);

    const activeSessions = activeTokens.filter(
      (token) => token.revokedAt === null && token.expiresAt > now,
    ).length;

    return {
      name: user.name,
      email: user.email,
      role: user.role ?? null,
      subscription: user.subscription ?? null,
      targetRole: profile?.targetRole ?? null,
      experienceYears: profile?.experienceYears ?? null,
      activeSessions,
    };
  }

  public async getInterviews(
    userId: number,
    startDate?: Date,
  ): Promise<AnalyticsInterviewRecord[]> {
    const rows = startDate
      ? await db.orm.public.Interview.where({ userId })
          .where((interview) => interview.createdAt.gte(startDate))
          .all()
      : await db.orm.public.Interview.where({ userId }).all();

    return rows.map((row) => ({
      id: row.id,
      targetRole: row.targetRole,
      status: row.status,
      overallScore: row.overallScore ?? null,
      createdAt:
        row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt),
    }));
  }

  public async getTurnsForInterviews(
    interviewIds: number[],
  ): Promise<AnalyticsTurnRecord[]> {
    if (interviewIds.length === 0) {
      return [];
    }

    const idSet = new Set(interviewIds);
    const turns = await db.orm.public.InterviewTurn.where((turn) =>
      turn.interviewId.in(interviewIds),
    ).all();

    return turns
      .filter((turn) => idSet.has(turn.interviewId))
      .map((turn) => ({
        score: turn.score ?? null,
      }));
  }
}
