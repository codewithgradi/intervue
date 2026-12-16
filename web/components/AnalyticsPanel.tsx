"use client";

import { useAnalytics } from "@/api/hooks/useAnalytics";
import type { AnalyticsRange } from "@/api/services/analyticsService";
import type { InterviewRecord } from "@/types/interview";

export interface AnalyticsPanelProps {
  interviews?: InterviewRecord[];
}

const RANGES: Array<{ value: AnalyticsRange; label: string }> = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "all", label: "All time" },
];

export function AnalyticsPanel({ interviews = [] }: AnalyticsPanelProps) {
  const { analyticsData, range, loadingAnalytics, error, fetchOverview } =
    useAnalytics("30d");

  const scoredSessions = interviews.filter((i) => i.overall_score !== null);
  const allTurns = interviews
    .flatMap((i) => i.turns ?? [])
    .filter((t) => t.score !== null);

  const fallbackAvgTurnScore =
    allTurns.length > 0
      ? Math.round(
          allTurns.reduce((sum, t) => sum + (t.score ?? 0), 0) /
            allTurns.length,
        )
      : null;

  const fallbackBestScore =
    scoredSessions.length > 0
      ? Math.max(...scoredSessions.map((i) => i.overall_score ?? 0))
      : null;

  const avgTurnScore = analyticsData
    ? analyticsData.turns.averageTurnScore
    : fallbackAvgTurnScore;
  const bestScore = analyticsData
    ? analyticsData.interviews.bestOverallScore
    : fallbackBestScore;
  const answeredQuestions = analyticsData
    ? analyticsData.turns.totalAnswered
    : allTurns.length;
  const completionRate = analyticsData
    ? analyticsData.interviews.completionRate
    : null;
  const totalSessions = analyticsData
    ? analyticsData.interviews.total
    : interviews.length;
  const completedSessions = analyticsData
    ? analyticsData.interviews.completed
    : interviews.filter((i) => i.status === "completed").length;
  const activeSessions = analyticsData
    ? analyticsData.account.activeSessions
    : null;

  // Build trend points from live API first, falling back to scored sessions if API trend is empty
  const apiTrend = analyticsData?.trend ?? [];
  const derivedTrend =
    apiTrend.length > 0
      ? apiTrend
      : scoredSessions.map((session) => ({
          date: new Date(session.started_at).toISOString().slice(0, 10),
          interviews: 1,
          averageScore: session.overall_score,
        }));

  const scoredTrendPoints = derivedTrend.filter(
    (pt): pt is { date: string; interviews: number; averageScore: number } =>
      pt.averageScore !== null && pt.averageScore !== undefined,
  );

  const svgWidth = 640;
  const svgHeight = 200;
  const padX = 38;
  const padTop = 18;
  const padBottom = 28;
  const plotWidth = svgWidth - padX * 2;
  const plotHeight = svgHeight - padTop - padBottom;

  const lineCoords = scoredTrendPoints.map((pt, idx) => {
    const x =
      scoredTrendPoints.length === 1
        ? padX + plotWidth / 2
        : padX + (idx / (scoredTrendPoints.length - 1)) * plotWidth;
    const clamped = Math.min(100, Math.max(0, pt.averageScore));
    const y = padTop + plotHeight - (clamped / 100) * plotHeight;
    return {
      x,
      y,
      date: pt.date,
      score: pt.averageScore,
      interviews: pt.interviews,
    };
  });

  const linePath =
    lineCoords.length > 0
      ? lineCoords
          .map(
            (c, i) =>
              `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`,
          )
          .join(" ")
      : "";

  const areaPath =
    lineCoords.length > 0
      ? `${linePath} L ${lineCoords[lineCoords.length - 1].x.toFixed(1)} ${(
          padTop + plotHeight
        ).toFixed(1)} L ${lineCoords[0].x.toFixed(1)} ${(
          padTop + plotHeight
        ).toFixed(1)} Z`
      : "";

  const roleRows =
    analyticsData && analyticsData.byTargetRole.length > 0
      ? analyticsData.byTargetRole
      : Object.values(
          interviews.reduce<
            Record<
              string,
              {
                targetRole: string;
                interviewCount: number;
                scoreSum: number;
                scoreCount: number;
              }
            >
          >((acc, item) => {
            const key = item.target_role;
            if (!acc[key]) {
              acc[key] = {
                targetRole: key,
                interviewCount: 0,
                scoreSum: 0,
                scoreCount: 0,
              };
            }
            acc[key].interviewCount += 1;
            if (item.overall_score !== null) {
              acc[key].scoreSum += item.overall_score;
              acc[key].scoreCount += 1;
            }
            return acc;
          }, {}),
        ).map((r) => ({
          targetRole: r.targetRole,
          interviewCount: r.interviewCount,
          averageScore:
            r.scoreCount > 0 ? Math.round(r.scoreSum / r.scoreCount) : null,
        }));

  const maxRoleCount =
    roleRows.length > 0
      ? Math.max(...roleRows.map((r) => r.interviewCount), 1)
      : 1;

  return (
    <div className="space-y-8">
      {/* Header + Range Selector */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Performance across completed interviews and individual question
            turns.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {RANGES.map((item) => {
            const active = range === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  void fetchOverview(item.value).catch(() => {});
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-purple-600 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          <span>Could not load analytics from API: {error}</span>
          <button
            type="button"
            onClick={() => {
              void fetchOverview(range).catch(() => {});
            }}
            className="font-semibold underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Avg. question score
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loadingAnalytics && !analyticsData
              ? "—"
              : avgTurnScore !== null && avgTurnScore !== undefined
                ? `${avgTurnScore}%`
                : "—"}
          </p>
          {loadingAnalytics && (
            <p className="mt-1 text-xs text-slate-400">Updating...</p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Highest session score
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loadingAnalytics && !analyticsData
              ? "—"
              : bestScore !== null && bestScore !== undefined
                ? `${bestScore}%`
                : "—"}
          </p>
          {completionRate !== null && (
            <p className="mt-1 text-xs text-slate-500">
              {completedSessions}/{totalSessions} completed ({completionRate}%)
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Answered questions
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loadingAnalytics && !analyticsData ? "—" : answeredQuestions}
          </p>
          {activeSessions !== null && (
            <p className="mt-1 text-xs text-slate-500">
              {activeSessions} active session{activeSessions === 1 ? "" : "s"}
            </p>
          )}
        </div>
      </div>

      {/* Score Trend Graph + Sessions by Target Role Bar Graph */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Score trend graph
              </h2>
              <p className="text-xs text-slate-500">
                Score progression across dates
              </p>
            </div>
            {analyticsData?.interviews.averageOverallScore !== null &&
              analyticsData?.interviews.averageOverallScore !== undefined && (
                <span className="rounded-lg bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700">
                  Avg {analyticsData.interviews.averageOverallScore}%
                </span>
              )}
          </div>

          <div className="mt-4">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="h-48 w-full overflow-visible"
              role="img"
              aria-label="Interview score trend graph"
            >
              {[0, 25, 50, 75, 100].map((tick) => {
                const y = padTop + plotHeight - (tick / 100) * plotHeight;
                return (
                  <g key={tick}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={padX + plotWidth}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={padX - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px]"
                    >
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {areaPath && (
                <path d={areaPath} fill="rgba(147, 51, 234, 0.12)" />
              )}

              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#9333ea"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {lineCoords.map((pt) => (
                <g key={pt.date}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4.5"
                    fill="#9333ea"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={Math.max(padTop + 10, pt.y - 8)}
                    textAnchor="middle"
                    className="fill-slate-700 text-[10px] font-semibold"
                  >
                    {pt.score}%
                  </text>
                  <text
                    x={pt.x}
                    y={svgHeight - 6}
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px]"
                  >
                    {pt.date.slice(5)}
                  </text>
                </g>
              ))}
            </svg>

            {lineCoords.length === 0 && (
              <p className="mt-2 text-center text-xs text-slate-500">
                {loadingAnalytics
                  ? "Loading score trend..."
                  : "No scored data points yet."}
              </p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Sessions by target role
          </h2>
          <p className="text-xs text-slate-500">
            Interview count and average score per role
          </p>

          {roleRows.length === 0 ? (
            <div className="mt-6 flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
              {loadingAnalytics
                ? "Loading role breakdown..."
                : "No role data available yet."}
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {roleRows.map((role) => {
                const widthPct = Math.round(
                  (role.interviewCount / maxRoleCount) * 100,
                );
                return (
                  <div key={role.targetRole} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        {role.targetRole}
                      </span>
                      <span className="text-slate-600">
                        {role.interviewCount}{" "}
                        {role.interviewCount === 1 ? "session" : "sessions"}
                        {role.averageScore !== null
                          ? ` · ${role.averageScore}% avg`
                          : ""}
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-purple-600 transition-all"
                        style={{
                          width: `${Math.min(100, Math.max(8, widthPct))}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Daily Activity Bar Chart */}
      {derivedTrend.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Daily session volume
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {derivedTrend.map((point) => {
              const maxSessions = Math.max(
                ...derivedTrend.map((p) => p.interviews),
                1,
              );
              const volPct = Math.round((point.interviews / maxSessions) * 100);
              return (
                <div
                  key={point.date}
                  className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      {point.date}
                    </span>
                    <span className="font-bold text-slate-900">
                      {point.interviews}{" "}
                      {point.interviews === 1 ? "session" : "sessions"}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className="h-full rounded-full bg-purple-600"
                      style={{
                        width: `${Math.min(100, Math.max(12, volPct))}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Avg:{" "}
                    {point.averageScore !== null
                      ? `${point.averageScore}%`
                      : "—"}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Session Score Bars */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Session score history
        </h2>

        {scoredSessions.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No scored sessions returned yet.
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {scoredSessions.map((session) => {
              const score = session.overall_score ?? 0;
              return (
                <div key={session.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">
                      {session.target_role} ·{" "}
                      <span className="text-slate-500">
                        {new Date(session.started_at).toLocaleDateString()}
                      </span>
                    </span>
                    <span className="font-bold text-slate-900">{score}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-purple-600"
                      style={{
                        width: `${Math.min(100, Math.max(0, score))}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
