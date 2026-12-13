import type { InterviewRecord } from "@/types/interview";

interface AnalyticsPanelProps {
  interviews: InterviewRecord[];
}

export function AnalyticsPanel({ interviews }: AnalyticsPanelProps) {
  const scoredSessions = interviews.filter((i) => i.overall_score !== null);
  const allTurns = interviews
    .flatMap((i) => i.turns)
    .filter((t) => t.score !== null);

  const avgTurnScore =
    allTurns.length > 0
      ? Math.round(
          allTurns.reduce((sum, t) => sum + (t.score ?? 0), 0) /
            allTurns.length,
        )
      : 0;

  const bestScore =
    scoredSessions.length > 0
      ? Math.max(...scoredSessions.map((i) => i.overall_score ?? 0))
      : 0;

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Analytics
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Performance across completed interviews and individual question turns.
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Avg. question score
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {allTurns.length > 0 ? `${avgTurnScore}%` : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Highest session score
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {scoredSessions.length > 0 ? `${bestScore}%` : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Answered questions
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {allTurns.length}
          </p>
        </div>
      </div>

      {/* Session Score Bars */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Session score history
        </h2>

        {scoredSessions.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            Complete an interview to see score bars.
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
                      style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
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
