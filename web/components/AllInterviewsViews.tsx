"use client";

import { useState, useEffect, useCallback } from "react";
import { useInterviewService } from "@/api/hooks/useInterviewSession";
import type { InterviewRecord } from "@/api/services/interviewService";
import { ErrorToast } from "./ErrorToast";

interface AllInterviewsViewProps {
  initialSelectedId?: number | null;
  onBack?: () => void;
  onUnauthorized?: () => void;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "Unknown date";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTimeDetail(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatScoreBadge(item: {
  overallScore?: number | null;
  score?: number | null;
}): string | null {
  const value =
    typeof item.overallScore === "number"
      ? item.overallScore
      : typeof item.score === "number"
        ? item.score
        : null;
  if (value === null) return null;
  return value > 10 ? `${value}%` : `${value}/10`;
}

function formatDuration(
  startedAt?: string | null,
  completedAt?: string | null,
): string | null {
  if (!startedAt || !completedAt) return null;
  const start = new Date(startedAt).getTime();
  const end = new Date(completedAt).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;

  const totalSeconds = Math.round((end - start) / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs}s`;
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

function getStatusBadge(status?: string | null) {
  const normalized = (status ?? "completed").toLowerCase();
  if (normalized === "completed" || normalized === "graded") {
    return "border-violet-200 bg-violet-50 text-violet-700";
  }
  if (normalized === "in_progress" || normalized === "active") {
    return "border-purple-200 bg-purple-50 text-purple-700";
  }
  return "border-slate-200 bg-slate-50 text-slate-600";
}

function InterviewsListSkeleton() {
  return (
    <div aria-busy="true" className="space-y-3">
      {[1, 2, 3, 4, 5].map((item) => (
        <div
          key={item}
          className="rounded-2xl border border-slate-200/80 bg-white p-5"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-4 w-48 animate-pulse rounded bg-slate-200/80" />
              <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
            </div>
            <div className="h-7 w-16 animate-pulse rounded-full bg-violet-50" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function AllInterviewsView({
  initialSelectedId = null,
  onBack,
  onUnauthorized,
}: AllInterviewsViewProps) {
  const {
    getAll,
    getOne,
    interviews,
    pagination,
    selectedInterview,
    loading,
    loadingOne,
    error,
    unauthorized,
  } = useInterviewService();

  const [page, setPage] = useState(1);
  const [activeId, setActiveId] = useState<number | null>(initialSelectedId);
  const [dismissedError, setDismissedError] = useState(false);

  const limit = 5;

  useEffect(() => {
    void getAll({ page, limit });
  }, [getAll, page]);

  useEffect(() => {
    if (initialSelectedId) {
      setActiveId(initialSelectedId);
      void getOne(initialSelectedId);
    }
  }, [initialSelectedId, getOne]);

  useEffect(() => {
    if (error) {
      setDismissedError(false);
    }
  }, [error]);

  const handleSelectInterview = useCallback(
    async (interview: InterviewRecord) => {
      setActiveId(interview.id);
      await getOne(interview.id);
    },
    [getOne],
  );

  const handleUnauthorizedAction = useCallback(() => {
    if (onUnauthorized) {
      onUnauthorized();
      return;
    }
    if (typeof window !== "undefined") {
      window.location.assign("/login");
    }
  }, [onUnauthorized]);

  if (unauthorized) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#FAFAFC] px-4 py-10 text-slate-900">
        <div
          role="alert"
          className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-8 text-center shadow-[0_20px_50px_rgba(15,23,42,0.06)]"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-100 bg-violet-50 text-violet-600">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.9}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <h1 className="mt-5 text-xl font-bold tracking-tight text-slate-900">
            Your session has expired
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {error?.message ||
              "Please sign in again to view your interview history."}
          </p>
          <button
            type="button"
            onClick={handleUnauthorizedAction}
            className="mt-6 inline-flex w-full cursor-pointer items-center justify-center rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(124,58,237,0.3)] transition hover:bg-violet-700"
          >
            Sign in to continue
          </button>
        </div>
      </div>
    );
  }

  const visibleError = dismissedError ? null : error;
  const activeSummary =
    selectedInterview?.summary ||
    selectedInterview?.feedback ||
    "No evaluation summary was attached to this session.";

  return (
    <div className="flex min-h-screen w-full justify-center bg-[#FAFAFC] px-4 py-10 text-slate-900">
      <div className="w-[94vw] max-w-6xl space-y-6 lg:w-[76vw]">
        <ErrorToast
          error={visibleError}
          onDismiss={() => setDismissedError(true)}
        />

        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white px-6 py-5 shadow-[0_12px_40px_rgba(15,23,42,0.03)] sm:px-8">
          <div className="flex items-center gap-3.5">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50/60 hover:text-violet-700"
              >
                <svg
                  className="h-3.5 w-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
                Back to profile
              </button>
            )}
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Interview History
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                Review past mock sessions, scores, and evaluation summaries.
              </p>
            </div>
          </div>

          {pagination && (
            <div className="flex items-center gap-2 rounded-2xl border border-violet-100 bg-violet-50/60 px-4 py-2 text-xs font-semibold text-violet-800">
              <span>{pagination.total} total sessions</span>
              <span className="text-violet-300">•</span>
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
            </div>
          )}
        </header>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {loading ? (
              <InterviewsListSkeleton />
            ) : interviews.length === 0 ? (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-10 text-center shadow-[0_12px_40px_rgba(15,23,42,0.03)]">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                    />
                  </svg>
                </div>
                <h2 className="mt-4 text-base font-bold text-slate-900">
                  No interviews recorded yet
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Completed mock interviews will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {interviews.map((interview) => {
                  const isSelected = activeId === interview.id;
                  const title =
                    interview.targetRole ||
                    interview.role ||
                    `Interview Session #${interview.id}`;
                  const badgeScore = formatScoreBadge(interview);

                  return (
                    <button
                      key={interview.id}
                      type="button"
                      onClick={() => void handleSelectInterview(interview)}
                      className={`group w-full cursor-pointer rounded-2xl border p-5 text-left transition ${
                        isSelected
                          ? "border-violet-500 bg-white shadow-[0_10px_30px_rgba(124,58,237,0.1)] ring-2 ring-violet-500/15"
                          : "border-slate-200/80 bg-white shadow-[0_4px_20px_rgba(15,23,42,0.02)] hover:border-violet-200 hover:bg-violet-50/20"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-900 group-hover:text-violet-700">
                              {title}
                            </span>
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold capitalize ${getStatusBadge(
                                interview.status,
                              )}`}
                            >
                              {interview.status || "completed"}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            Session #{interview.id} •{" "}
                            {formatDateTime(interview.createdAt)}
                            {typeof interview.questionCount === "number"
                              ? ` • ${interview.questionCount}${
                                  typeof interview.maxQuestions === "number"
                                    ? `/${interview.maxQuestions}`
                                    : ""
                                } Qs`
                              : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          {badgeScore && (
                            <span className="rounded-xl border border-violet-100 bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">
                              {badgeScore}
                            </span>
                          )}
                          <span className="text-xs font-semibold text-violet-600 transition-transform group-hover:translate-x-0.5">
                            Inspect →
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5">
                <button
                  type="button"
                  disabled={!pagination.hasPreviousPage || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50/50 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ← Previous
                </button>

                <span className="text-xs font-medium text-slate-500">
                  Page{" "}
                  <strong className="text-slate-900">{pagination.page}</strong>{" "}
                  of{" "}
                  <strong className="text-slate-900">
                    {pagination.totalPages}
                  </strong>
                </span>

                <button
                  type="button"
                  disabled={!pagination.hasNextPage || loading}
                  onClick={() => setPage((p) => p + 1)}
                  className="cursor-pointer rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next →
                </button>
              </div>
            )}
          </div>

          <aside className="lg:col-span-5">
            <div className="sticky top-8 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.04)] sm:p-7">
              {loadingOne ? (
                <div className="space-y-4">
                  <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 w-28 animate-pulse rounded bg-slate-100" />
                  <div className="h-32 w-full animate-pulse rounded-2xl bg-slate-100" />
                </div>
              ) : selectedInterview ? (
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold tracking-wider text-violet-600 uppercase">
                          Session #{selectedInterview.id}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold capitalize ${getStatusBadge(
                            selectedInterview.status,
                          )}`}
                        >
                          {selectedInterview.status || "completed"}
                        </span>
                      </div>
                      <h2 className="mt-1 text-lg font-bold text-slate-900">
                        {selectedInterview.targetRole ||
                          selectedInterview.role ||
                          "Mock Interview"}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Recorded on{" "}
                        {formatDateTime(selectedInterview.createdAt)}
                      </p>
                    </div>

                    {formatScoreBadge(selectedInterview) && (
                      <div className="shrink-0 rounded-2xl border border-violet-200 bg-violet-50 px-3.5 py-2 text-center">
                        <p className="text-[10px] font-semibold tracking-wide text-violet-600 uppercase">
                          Overall Score
                        </p>
                        <p className="text-lg font-extrabold text-violet-800">
                          {formatScoreBadge(selectedInterview)}
                        </p>
                      </div>
                    )}
                  </div>

                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                      <dt className="text-slate-400">Questions Answered</dt>
                      <dd className="mt-1 font-semibold text-slate-900">
                        {typeof selectedInterview.questionCount === "number"
                          ? `${selectedInterview.questionCount}${
                              typeof selectedInterview.maxQuestions === "number"
                                ? ` / ${selectedInterview.maxQuestions}`
                                : ""
                            }`
                          : "—"}
                      </dd>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                      <dt className="text-slate-400">Duration</dt>
                      <dd className="mt-1 font-semibold text-slate-900">
                        {formatDuration(
                          selectedInterview.startedAt,
                          selectedInterview.completedAt,
                        ) || "—"}
                      </dd>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                      <dt className="text-slate-400">Started At</dt>
                      <dd className="mt-1 font-semibold text-slate-900">
                        {formatDateTimeDetail(selectedInterview.startedAt)}
                      </dd>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                      <dt className="text-slate-400">Completed At</dt>
                      <dd className="mt-1 font-semibold text-slate-900">
                        {formatDateTimeDetail(selectedInterview.completedAt)}
                      </dd>
                    </div>
                  </dl>

                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
                        Evaluation Summary
                      </h3>
                      <span className="h-1.5 w-1.5 rounded-full bg-violet-600" />
                    </div>
                    <div className="mt-2 rounded-2xl border border-violet-100/80 bg-[#FAFAFC] p-4 text-sm leading-relaxed whitespace-pre-line text-slate-700">
                      {activeSummary}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-10 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-100 bg-violet-50 text-violet-600">
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.9}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <h2 className="mt-3 text-sm font-bold text-slate-900">
                    Select an interview to inspect
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Click any interview session on the left to load its score,
                    duration, and evaluation summary.
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
