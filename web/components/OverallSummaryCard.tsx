"use client";

import { useState, useEffect, useCallback, type MouseEvent } from "react";
import Link from "next/link";
import type { InterviewRecord } from "@/types/interview";
import { useFeedback } from "@/api/hooks/useFeedback";

interface OverallSummaryCardProps {
  interview: InterviewRecord & { id?: number };
}

export function OverallSummaryCard({ interview }: OverallSummaryCardProps) {
  const { evaluateOverall, loadingOverall, error } = useFeedback();

  const [overallScore, setOverallScore] = useState<number | null>(
    typeof interview.overall_score === "number"
      ? interview.overall_score
      : null,
  );
  const [summary, setSummary] = useState<string>(interview.summary ?? "");
  const [localError, setLocalError] = useState<string | null>(null);

  const interviewId = Number(interview.id);
  const hasValidInterviewId = Number.isFinite(interviewId) && interviewId > 0;

  const runOverallEvaluation = useCallback(async () => {
    setLocalError(null);

    if (!hasValidInterviewId) {
      setLocalError("Missing valid interviewId.");
      return;
    }

    try {
      const result = await evaluateOverall(interviewId);
      setOverallScore(result.overallScore);
      setSummary(result.overallFeedback);
    } catch {
      // Error surfaced via `error` from useFeedback
    }
  }, [hasValidInterviewId, evaluateOverall, interviewId]);

  useEffect(() => {
    if (!summary && hasValidInterviewId) {
      void runOverallEvaluation();
    }
  }, [summary, hasValidInterviewId, runOverallEvaluation]);

  const handleGenerateOverallFeedback = async (
    e: MouseEvent<HTMLButtonElement>,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    await runOverallEvaluation();
  };

  const displayError = localError || error;

  return (
    <section className="relative z-10 space-y-6 rounded-2xl border-2 border-purple-200 bg-white p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-purple-600">
            Session complete
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Overall performance · {interview.target_role}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={loadingOverall}
            onClick={handleGenerateOverallFeedback}
            className="cursor-pointer rounded-xl border border-purple-200 bg-purple-50 px-4 py-2.5 text-xs font-semibold text-purple-700 transition hover:bg-purple-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loadingOverall
              ? "Evaluating session..."
              : summary
                ? "Refresh overall feedback"
                : "Generate overall feedback"}
          </button>

          <div className="rounded-2xl bg-purple-600 px-5 py-3 text-white">
            <span className="block text-[11px] font-medium text-purple-100">
              Overall score
            </span>
            <span className="text-2xl font-bold">
              {overallScore !== null ? `${overallScore}%` : "—"}
            </span>
          </div>
        </div>
      </div>

      {displayError && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
          {displayError}
        </p>
      )}

      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Overall feedback
        </h3>
        <p className="text-sm leading-relaxed text-slate-700">
          {loadingOverall ? "Evaluating session with AI..." : summary || "—"}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Link
          href="/interview"
          className="rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-700"
        >
          Practice again
        </Link>
        <Link
          href="/dashboard"
          className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Back to dashboard
        </Link>
      </div>
    </section>
  );
}
