import {
  type AnalyticsOverview,
  type AnalyticsRange,
  type AnalyticsRepository,
  type InterviewTrendPoint,
  type RolePerformance,
} from "./analytics.types";

export class AnalyticsService {
  constructor(private readonly repository: AnalyticsRepository) {}

  private getStartDate(range: AnalyticsRange): Date | undefined {
    if (range === "all") {
      return undefined;
    }

    const daysMap: Record<Exclude<AnalyticsRange, "all">, number> = {
      "7d": 7,
      "30d": 30,
      "90d": 90,
    };

    const start = new Date();
    start.setUTCDate(start.getUTCDate() - daysMap[range]);
    start.setUTCHours(0, 0, 0, 0);
    return start;
  }

  private roundToOneDecimal(value: number | null | undefined): number | null {
    if (value === null || value === undefined || Number.isNaN(value)) {
      return null;
    }
    return Math.round(value * 10) / 10;
  }

  public async getOverview(
    userId: number,
    range: AnalyticsRange = "30d",
  ): Promise<AnalyticsOverview> {
    const startDate = this.getStartDate(range);
    const now = new Date();

    const [account, interviews] = await Promise.all([
      this.repository.getAccountSummary(userId, now),
      this.repository.getInterviews(userId, startDate),
    ]);

    if (!account) {
      throw new Error(`User with id ${userId} not found`);
    }

    const interviewIds = interviews.map((item) => item.id);
    const turns =
      interviewIds.length > 0
        ? await this.repository.getTurnsForInterviews(interviewIds)
        : [];

    const totalInterviews = interviews.length;
    const completedInterviews = interviews.filter(
      (item) => item.status === "completed",
    ).length;
    const inProgressInterviews = Math.max(
      0,
      totalInterviews - completedInterviews,
    );
    const completionRate =
      totalInterviews > 0
        ? Math.round((completedInterviews / totalInterviews) * 1000) / 10
        : 0;

    const scoredInterviews = interviews.filter(
      (item): item is typeof item & { overallScore: number } =>
        item.overallScore !== null,
    );

    const averageOverallScore =
      scoredInterviews.length > 0
        ? this.roundToOneDecimal(
            scoredInterviews.reduce((sum, item) => sum + item.overallScore, 0) /
              scoredInterviews.length,
          )
        : null;

    const bestOverallScore =
      scoredInterviews.length > 0
        ? Math.max(...scoredInterviews.map((item) => item.overallScore))
        : null;

    const scoredTurns = turns.filter(
      (turn): turn is typeof turn & { score: number } => turn.score !== null,
    );

    const averageTurnScore =
      scoredTurns.length > 0
        ? this.roundToOneDecimal(
            scoredTurns.reduce((sum, turn) => sum + turn.score, 0) /
              scoredTurns.length,
          )
        : null;

    const roleMap = new Map<
      string,
      { count: number; scoreSum: number; scoreCount: number }
    >();
    const trendMap = new Map<
      string,
      { count: number; scoreSum: number; scoreCount: number }
    >();

    for (const item of interviews) {
      const roleEntry = roleMap.get(item.targetRole) ?? {
        count: 0,
        scoreSum: 0,
        scoreCount: 0,
      };
      roleEntry.count += 1;
      if (item.overallScore !== null) {
        roleEntry.scoreSum += item.overallScore;
        roleEntry.scoreCount += 1;
      }
      roleMap.set(item.targetRole, roleEntry);

      const dateKey = item.createdAt.toISOString().slice(0, 10);
      const trendEntry = trendMap.get(dateKey) ?? {
        count: 0,
        scoreSum: 0,
        scoreCount: 0,
      };
      trendEntry.count += 1;
      if (item.overallScore !== null) {
        trendEntry.scoreSum += item.overallScore;
        trendEntry.scoreCount += 1;
      }
      trendMap.set(dateKey, trendEntry);
    }

    const byTargetRole: RolePerformance[] = Array.from(roleMap.entries())
      .map(([targetRole, stats]) => ({
        targetRole,
        interviewCount: stats.count,
        averageScore:
          stats.scoreCount > 0
            ? this.roundToOneDecimal(stats.scoreSum / stats.scoreCount)
            : null,
      }))
      .sort((a, b) => b.interviewCount - a.interviewCount);

    const trend: InterviewTrendPoint[] = Array.from(trendMap.entries())
      .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
      .map(([date, stats]) => ({
        date,
        interviews: stats.count,
        averageScore:
          stats.scoreCount > 0
            ? this.roundToOneDecimal(stats.scoreSum / stats.scoreCount)
            : null,
      }));

    return {
      userId,
      range,
      account,
      interviews: {
        total: totalInterviews,
        completed: completedInterviews,
        inProgress: inProgressInterviews,
        completionRate,
        averageOverallScore,
        bestOverallScore,
      },
      turns: {
        totalAnswered: turns.length,
        averageTurnScore,
      },
      byTargetRole,
      trend,
    };
  }
}
