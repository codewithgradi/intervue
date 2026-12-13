import Link from "next/link";
import type { InterviewRecord } from "@/types/interview";

interface OverallSummaryCardProps {
  interview: InterviewRecord;
}

export function OverallSummaryCard({ interview }: OverallSummaryCardProps) {
  return (
    <section className="space-y-6 rounded-2xl border-2 border-purple-200 bg-white p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-purple-600">
            Session complete
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Overall performance · {interview.target_role}
          </h2>
        </div>

        <div className="rounded-2xl bg-purple-600 px-5 py-3 text-white">
          <span className="block text-[11px] font-medium text-purple-100">
            Overall score
          </span>
          <span className="text-2xl font-bold">
            {interview.overall_score !== null
              ? `${interview.overall_score}%`
              : "—"}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Overall feedback
        </h3>
        <p className="text-sm leading-relaxed text-slate-700">
          {interview.summary ||
            "You completed every question in this session. Focus on quantifying outcomes in the Result section for even stronger answers."}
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
