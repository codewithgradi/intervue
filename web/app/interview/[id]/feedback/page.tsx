"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { TurnFeedbackCard } from "@/components/TurnFeedbackCard";
import { OverallSummaryCard } from "@/components/OverallSummaryCard";
import type { InterviewRecord } from "@/types/interview";

const SAMPLE_INTERVIEW: InterviewRecord = {
  id: 1,
  user_id: 1,
  target_role: "Backend Engineer",
  max_questions: 2,
  question_count: 2,
  status: "completed",
  overall_score: 84,
  summary:
    "Clear structure across both responses with strong ownership. Add concrete latency or throughput numbers in your Result step to push scores above 90%.",
  started_at: "2026-12-13T10:00:00.000Z",
  completed_at: "2026-12-13T10:14:00.000Z",
  turns: [
    {
      id: 101,
      interview_id: 1,
      question_index: 1,
      question_text:
        "Describe a production bottleneck you diagnosed and fixed.",
      user_answer:
        "An API endpoint slowed down during peak traffic due to N+1 queries. I introduced batched queries and indexing, cutting response time significantly.",
      feedback:
        "Good problem diagnosis and clear technical fix. Quantify the exact latency drop.",
      score: 86,
      star_breakdown: {
        situation: "Endpoint latency spiked under peak concurrent requests.",
        task: "Restore fast response times without dropping request volume.",
        action:
          "Identified N+1 queries, added indexes, and batched data loading.",
        result: "Response times dropped consistently during peak load.",
      },
    },
    {
      id: 102,
      interview_id: 1,
      question_index: 2,
      question_text:
        "How do you handle conflicting requirements from stakeholders?",
      user_answer:
        "I clarify trade-offs on scope and timeline, document options clearly, and align on a phased rollout.",
      feedback:
        "Practical, calm approach. Mention how you confirm success criteria before building.",
      score: 82,
      star_breakdown: {
        situation:
          "Two stakeholders requested competing priorities for the same release.",
        task: "Deliver core value on schedule without scope creep.",
        action:
          "Laid out trade-offs transparently and proposed a two-phase delivery.",
        result:
          "Both stakeholders agreed on the phased plan and shipped on time.",
      },
    },
  ],
};

export default function InterviewFeedbackPage() {
  const interview = SAMPLE_INTERVIEW;
  const [index, setIndex] = useState(0);
  const [showOverall, setShowOverall] = useState(false);

  const currentTurn = interview.turns[index];
  const isLastTurn = index === interview.turns.length - 1;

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
        {!showOverall ? (
          <>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Question feedback</span>
              <span>
                {index + 1} / {interview.turns.length}
              </span>
            </div>

            <TurnFeedbackCard
              turn={currentTurn}
              totalQuestions={interview.turns.length}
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
