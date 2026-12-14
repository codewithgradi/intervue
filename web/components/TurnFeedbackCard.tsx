"use client";

import { useState, useEffect, useCallback, type MouseEvent } from "react";
import type { InterviewTurnRecord } from "@/types/interview";
import { useFeedback } from "@/api/hooks/useFeedback";

interface TurnFeedbackCardProps {
  turn: InterviewTurnRecord & { id?: number; interview_id?: number };
  totalQuestions: number;
  onFeedbackUpdated?: (turnId: number, score: number, feedback: string) => void;
}

export function TurnFeedbackCard({
  turn,
  totalQuestions,
  onFeedbackUpdated,
}: TurnFeedbackCardProps) {
  const { evaluateTurn, loadingTurn, error } = useFeedback();

  const [score, setScore] = useState<number | null>(
    typeof turn.score === "number" ? turn.score : null,
  );
  const [feedback, setFeedback] = useState<string>(turn.feedback ?? "");
  const [localError, setLocalError] = useState<string | null>(null);

  const interviewId = Number(turn.interview_id);
  const turnId = Number(turn.id);
  const hasValidIds =
    Number.isFinite(interviewId) &&
    interviewId > 0 &&
    Number.isFinite(turnId) &&
    turnId > 0;

  const runTurnEvaluation = useCallback(async () => {
    setLocalError(null);

    if (!hasValidIds) {
      setLocalError("Missing valid interviewId or turnId.");
      return;
    }

    try {
      const result = await evaluateTurn(interviewId, turnId);
      setScore(result.score);
      setFeedback(result.feedback);
      onFeedbackUpdated?.(turnId, result.score, result.feedback);
    } catch {
      // Error surfaced via `error` from useFeedback
    }
  }, [hasValidIds, evaluateTurn, interviewId, turnId, onFeedbackUpdated]);

  useEffect(() => {
    if (!feedback && hasValidIds) {
      void runTurnEvaluation();
    }
  }, [feedback, hasValidIds, runTurnEvaluation]);

  const handleGenerateTurnFeedback = async (
    e: MouseEvent<HTMLButtonElement>,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    await runTurnEvaluation();
  };

  const displayError = localError || error;

  return (
    <article className="relative z-10 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-semibold text-purple-600">
            Question {turn.question_index} of {totalQuestions}
          </p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">
            {turn.question_text || `Question ${turn.question_index}`}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={loadingTurn}
            onClick={handleGenerateTurnFeedback}
            className="cursor-pointer rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-purple-700 transition hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loadingTurn
              ? "Evaluating..."
              : feedback
                ? "Re-evaluate answer"
                : "Generate feedback"}
          </button>

          <div className="rounded-xl border border-purple-200 bg-purple-50 px-3.5 py-2 text-right">
            <span className="block text-[11px] font-medium text-purple-700">
              Score
            </span>
            <span className="text-lg font-bold text-purple-900">
              {score !== null ? `${score}%` : "—"}
            </span>
          </div>
        </div>
      </div>

      {displayError && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
          {displayError}
        </p>
      )}

      {turn.user_answer && (
        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Your answer
          </h3>
          <p className="rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
            {turn.user_answer}
          </p>
        </div>
      )}

      <div className="space-y-1.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Question feedback
        </h3>
        <p className="text-sm leading-relaxed text-slate-700">
          {loadingTurn ? "Evaluating with AI..." : feedback || "—"}
        </p>
      </div>

      {turn.star_breakdown && (
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            STAR breakdown
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-xs font-bold text-slate-900">Situation</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {turn.star_breakdown.situation}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-xs font-bold text-slate-900">Task</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {turn.star_breakdown.task}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-xs font-bold text-slate-900">Action</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {turn.star_breakdown.action}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-xs font-bold text-slate-900">Result</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {turn.star_breakdown.result}
              </p>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
