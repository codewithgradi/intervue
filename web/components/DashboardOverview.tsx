"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAnalytics } from "@/api/hooks/useAnalytics";
import { useInterviewService } from "@/api/hooks/useInterviewSession";
import type { InterviewRecord } from "@/api/services/interviewService";
import type { ProfileRecord } from "@/types/interview";

interface DashboardOverviewProps {
  profile: ProfileRecord;
  interviews?: InterviewRecord[];
}

function getSessionScore(session: InterviewRecord): number | null {
  if (
    typeof session.overallScore === "number" &&
    Number.isFinite(session.overallScore)
  ) {
    return session.overallScore;
  }
  if (typeof session.score === "number" && Number.isFinite(session.score)) {
    return session.score;
  }
  return null;
}

function getSessionRole(session: InterviewRecord): string {
  return (
    session.targetRole ||
    session.role ||
    (typeof session.roleLevel === "string" && session.roleLevel.trim()
      ? `${session.roleLevel} Interview`
      : "Interview Session")
  );
}

function getSessionDate(session: InterviewRecord): string {
  const rawDate = session.startedAt || session.createdAt;
  const parsed = new Date(rawDate);
  return Number.isNaN(parsed.getTime()) ? rawDate : parsed.toLocaleDateString();
}

export function DashboardOverview({
  profile,
  interviews: initialInterviews = [],
}: DashboardOverviewProps) {
  const router = useRouter();
  const { analyticsData, loadingAnalytics } = useAnalytics("30d");
  const {
    interviews: fetchedInterviews,
    loading: loadingInterviews,
    getAll,
  } = useInterviewService();

  useEffect(() => {
    void getAll({ page: 1, limit: 5 }).catch(() => {});
  }, [getAll]);

  const rawSessions =
    fetchedInterviews.length > 0 ? fetchedInterviews : initialInterviews;

  const recentFiveInterviews = [...rawSessions]
    .sort((a, b) => {
      const timeA = new Date(a.startedAt || a.createdAt).getTime();
      const timeB = new Date(b.startedAt || b.createdAt).getTime();
      return (
        (Number.isNaN(timeB) ? 0 : timeB) - (Number.isNaN(timeA) ? 0 : timeA)
      );
    })
    .slice(0, 5);

  const fallbackCompleted = recentFiveInterviews.filter(
    (i) => i.status === "completed" && getSessionScore(i) !== null,
  );
  const fallbackAvgScore =
    fallbackCompleted.length > 0
      ? Math.round(
          fallbackCompleted.reduce(
            (acc, item) => acc + (getSessionScore(item) ?? 0),
            0,
          ) / fallbackCompleted.length,
        )
      : null;

  const completedCount = analyticsData
    ? analyticsData.interviews.completed
    : fallbackCompleted.length;
  const avgScore = analyticsData
    ? analyticsData.interviews.averageOverallScore !== null
      ? Math.round(analyticsData.interviews.averageOverallScore)
      : null
    : fallbackAvgScore;
  const completionRate = analyticsData
    ? analyticsData.interviews.completionRate
    : null;
  const bestScore = analyticsData?.interviews.bestOverallScore ?? null;
  const answeredQuestions = analyticsData?.turns.totalAnswered ?? null;
  const targetRole =
    analyticsData?.account.targetRole || profile.target_role || null;
  const displayName = analyticsData?.account.name || "there";

  const handleOpenProfile = () => {
    router.push("/profile");
  };

  const handleRestartTour = () => {
    window.dispatchEvent(new Event("intervue:replay-tour"));
  };

  return (
    <div className="space-y-8">
      {/* Welcoming Header */}
      <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-purple-50/80 via-white to-slate-50 p-6 shadow-xs sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-200/80 bg-white px-3 py-1 text-xs font-medium text-purple-700">
              <span>Welcome back, {displayName}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {targetRole ? `Prep for ${targetRole}` : "Interview Dashboard"}
            </h1>
            <p className="max-w-2xl text-sm text-slate-600">
              {profile.headline ||
                "Track your practice sessions, review STAR feedback, and build confidence for your next role."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleRestartTour}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:border-purple-200 hover:bg-purple-50/50 hover:text-purple-700"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-4 w-4 text-slate-500"
              >
                <circle cx="12" cy="12" r="9" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.75 9.25a2.25 2.25 0 1 1 3.5 1.87c-.72.46-1.25.92-1.25 1.88m0 3h.01"
                />
              </svg>
              <span>Guide tour</span>
            </button>

            <Link
              href="/interview"
              data-tour="start-interview"
              className="inline-flex items-center justify-center rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-purple-700"
            >
              Start new interview
            </Link>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div data-tour="dashboard-stats" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">
            Sessions completed
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loadingAnalytics && !analyticsData ? "—" : completedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {completionRate !== null
              ? `${completionRate}% completion rate (30d)`
              : "Completed interview sessions"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Average score</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {avgScore !== null ? `${avgScore}%` : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {bestScore !== null && bestScore !== undefined
              ? `Best session: ${bestScore}%`
              : "Overall performance average"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Target role</p>
          <p className="mt-2 truncate text-lg font-semibold text-slate-900">
            {targetRole || "Not set"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {answeredQuestions !== null
              ? `${answeredQuestions} answered questions`
              : "Set your goal in profile"}
          </p>
        </div>
      </div>

      {/* 5 Most Recent Sessions */}
      <section data-tour="recent-sessions" className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Recent sessions
            </h2>
            <p className="text-xs text-slate-500">
              Showing up to 5 most recent interviews · Click a session to open
              your profile
            </p>
          </div>
          <Link
            href="/analytics"
            className="text-xs font-semibold text-purple-600 transition hover:text-purple-700"
          >
            View analytics
          </Link>
        </div>

        {loadingInterviews && recentFiveInterviews.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-medium text-slate-600">
              Loading recent sessions...
            </p>
          </div>
        ) : recentFiveInterviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              No interview sessions yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Start a session to practice behavioral and technical answers with
              STAR feedback.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
            {recentFiveInterviews.map((session) => {
              const score = getSessionScore(session);
              const questionProgress =
                session.questionCount !== null &&
                session.questionCount !== undefined
                  ? session.maxQuestions !== null &&
                    session.maxQuestions !== undefined
                    ? `${session.questionCount} / ${session.maxQuestions} questions · `
                    : `${session.questionCount} questions · `
                  : "";

              return (
                <div
                  key={session.id}
                  role="button"
                  tabIndex={0}
                  onClick={handleOpenProfile}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleOpenProfile();
                    }
                  }}
                  className="flex cursor-pointer flex-col justify-between gap-3 px-5 py-4 transition hover:bg-purple-50/40 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {getSessionRole(session)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {questionProgress}
                      {getSessionDate(session)}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-900">
                      {score !== null ? `${score}%` : "In progress"}
                    </span>
                    <Link
                      href={
                        session.status === "completed"
                          ? `/interview/${session.id}/feedback`
                          : `/interview?sessionId=${session.id}`
                      }
                      onClick={(e) => e.stopPropagation()}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-purple-200 hover:bg-purple-50 hover:text-purple-700"
                    >
                      {session.status === "completed"
                        ? "Review feedback"
                        : "Resume"}
                    </Link>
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
