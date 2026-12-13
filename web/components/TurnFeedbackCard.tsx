import type { InterviewTurnRecord } from "@/types/interview";

interface TurnFeedbackCardProps {
  turn: InterviewTurnRecord;
  totalQuestions: number;
}

export function TurnFeedbackCard({
  turn,
  totalQuestions,
}: TurnFeedbackCardProps) {
  return (
    <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      {/* Header + Question Score */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-semibold text-purple-600">
            Question {turn.question_index} of {totalQuestions}
          </p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">
            {turn.question_text}
          </h2>
        </div>

        <div className="rounded-xl border border-purple-200 bg-purple-50 px-3.5 py-2 text-right">
          <span className="block text-[11px] font-medium text-purple-700">
            Score
          </span>
          <span className="text-lg font-bold text-purple-900">
            {turn.score !== null ? `${turn.score}%` : "—"}
          </span>
        </div>
      </div>

      {/* User Answer */}
      <div className="space-y-1.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Your answer
        </h3>
        <p className="rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
          {turn.user_answer}
        </p>
      </div>

      {/* Question Feedback */}
      {turn.feedback && (
        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Question feedback
          </h3>
          <p className="text-sm leading-relaxed text-slate-700">
            {turn.feedback}
          </p>
        </div>
      )}

      {/* STAR Breakdown */}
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
