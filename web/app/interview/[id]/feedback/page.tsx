"use client";

import { Suspense, useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { TurnFeedbackCard } from "@/components/TurnFeedbackCard";
import { OverallSummaryCard } from "@/components/OverallSummaryCard";
import { useFeedback } from "@/api/hooks/useFeedback";
import type { InterviewRecord, InterviewTurnRecord } from "@/types/interview";

type HydratedTurnRecord = InterviewTurnRecord & {
  id: number;
  interview_id: number;
};

function FeedbackPageContent() {
  const params = useParams<{ id?: string }>();
  const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const parsedInterviewId = Number(rawId);
  const interviewId =
    Number.isFinite(parsedInterviewId) && parsedInterviewId > 0
      ? parsedInterviewId
      : 0;

  const { interviewData, loadingInterview, error, fetchInterview } =
    useFeedback();

  const [index, setIndex] = useState(0);
  const [showOverall, setShowOverall] = useState(false);
  const [turnOverrides, setTurnOverrides] = useState<
    Record<number, { score: number; feedback: string }>
  >({});

  useEffect(() => {
    if (interviewId > 0) {
      void fetchInterview(interviewId).catch(() => {});
    }
  }, [interviewId, fetchInterview]);

  const turns: HydratedTurnRecord[] = useMemo(() => {
    const rawTurns = interviewData?.turns ?? [];
    return rawTurns
      .filter(
        (t): t is HydratedTurnRecord => typeof t.id === "number" && t.id > 0,
      )
      .map((t) => {
        const override = turnOverrides[t.id];
        return {
          ...t,
          id: t.id,
          interview_id: t.interview_id ?? interviewId,
          score: override ? override.score : (t.score ?? null),
          feedback: override ? override.feedback : (t.feedback ?? null),
        };
      });
  }, [interviewData, turnOverrides, interviewId]);

  const interview: InterviewRecord | null = useMemo(() => {
    if (!interviewData) return null;
    return {
      ...interviewData,
      id: interviewData.id ?? interviewId,
      overall_score: interviewData.overall_score ?? null,
      summary: interviewData.summary ?? "",
      turns,
    };
  }, [interviewData, interviewId, turns]);

  const handleFeedbackUpdated = (
    turnId: number,
    score: number,
    feedback: string,
  ) => {
    setTurnOverrides((prev) => ({
      ...prev,
      [turnId]: { score, feedback },
    }));
  };

  if (!interviewId) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          Missing or invalid interview ID in route parameters.
        </div>
      </AppShell>
    );
  }

  if (loadingInterview) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Loading interview turns...
        </div>
      </AppShell>
    );
  }

  if (error || !interview) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl space-y-3 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          <p>{error || "Could not load interview feedback."}</p>
          <button
            type="button"
            onClick={() => void fetchInterview(interviewId).catch(() => {})}
            className="cursor-pointer rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700"
          >
            Retry
          </button>
        </div>
      </AppShell>
    );
  }

  if (turns.length === 0) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          No recorded turns were found for this interview session.
        </div>
      </AppShell>
    );
  }

  const currentTurn = turns[index];
  const isLastTurn = index >= turns.length - 1;

  const handleNext = () => {
    if (!isLastTurn) {
      setIndex((prev) => prev + 1);
    } else {
      setShowOverall(true);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        {!showOverall && currentTurn ? (
          <>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Question feedback</span>
              <span>
                {index + 1} / {turns.length}
              </span>
            </div>

            <TurnFeedbackCard
              key={currentTurn.id}
              turn={currentTurn}
              totalQuestions={turns.length}
              onFeedbackUpdated={handleFeedbackUpdated}
            />

            <div className="flex items-center justify-between">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => setIndex((prev) => prev - 1)}
                className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous question
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="cursor-pointer rounded-xl bg-purple-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-purple-700"
              >
                {isLastTurn
                  ? "See overall score & feedback"
                  : "Next question feedback"}
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <OverallSummaryCard interview={interview} />
            <button
              type="button"
              onClick={() => {
                setShowOverall(false);
                setIndex(0);
              }}
              className="cursor-pointer text-xs font-semibold text-purple-600 hover:text-purple-700"
            >
              Review individual question feedback again
            </button>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function InterviewFeedbackPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            Loading feedback...
          </div>
        </AppShell>
      }
    >
      <FeedbackPageContent />
    </Suspense>
  );
}
