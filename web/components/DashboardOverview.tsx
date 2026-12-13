import Link from "next/link";
import type { InterviewRecord, ProfileRecord } from "@/types/interview";

interface DashboardOverviewProps {
  profile: ProfileRecord;
  interviews: InterviewRecord[];
}

export function DashboardOverview({
  profile,
  interviews,
}: DashboardOverviewProps) {
  const completed = interviews.filter(
    (i) => i.status === "completed" && i.overall_score !== null,
  );
  const avgScore =
    completed.length > 0
      ? Math.round(
          completed.reduce((acc, item) => acc + (item.overall_score ?? 0), 0) /
            completed.length,
        )
      : null;

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-slate-500">Workspace</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
            {profile.target_role
              ? `Prep for ${profile.target_role}`
              : "Interview Dashboard"}
          </h1>
          {profile.headline && (
            <p className="mt-1 text-sm text-slate-600">{profile.headline}</p>
          )}
        </div>

        <Link
          href="/interview"
          className="inline-flex items-center justify-center rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-700"
        >
          Start new interview
        </Link>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Sessions completed
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {completed.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Average score</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {avgScore !== null ? `${avgScore}%` : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Target role</p>
          <p className="mt-2 truncate text-lg font-semibold text-slate-900">
            {profile.target_role || "Not set"}
          </p>
        </div>
      </div>

      {/* Recent Sessions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Recent sessions
          </h2>
          <Link
            href="/analytics"
            className="text-xs font-semibold text-purple-600 hover:text-purple-700"
          >
            View analytics
          </Link>
        </div>

        {interviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              No interview sessions yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Start a session to practice behavioral and technical answers with
              STAR feedback.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
            {interviews.map((session) => (
              <div
                key={session.id}
                className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {session.target_role}
                  </p>
                  <p className="text-xs text-slate-500">
                    {session.question_count} / {session.max_questions} questions
                    · {new Date(session.started_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-sm font-bold text-slate-900">
                    {session.overall_score !== null
                      ? `${session.overall_score}%`
                      : "In progress"}
                  </span>
                  <Link
                    href={
                      session.status === "completed"
                        ? `/interview/${session.id}/feedback`
                        : `/interview?sessionId=${session.id}`
                    }
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    {session.status === "completed"
                      ? "Review feedback"
                      : "Resume"}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
