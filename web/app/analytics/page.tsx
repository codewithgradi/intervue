import { AppShell } from "@/components/AppShell";
import { AnalyticsPanel } from "@/components/AnalyticsPanel";
import type { InterviewRecord } from "@/types/interview";

const SAMPLE_INTERVIEWS: InterviewRecord[] = [
  {
    id: 1,
    user_id: 1,
    target_role: "Backend Engineer",
    max_questions: 8,
    question_count: 8,
    status: "completed",
    overall_score: 74,
    summary:
      "Solid technical explanations; tighten the Result metrics in behavioral answers.",
    started_at: "2026-12-02T09:15:00.000Z",
    completed_at: "2026-12-02T09:38:00.000Z",
    turns: [
      {
        id: 11,
        interview_id: 1,
        question_index: 1,
        question_text: "Describe an API bottleneck you resolved in production.",
        user_answer:
          "Indexed slow PostgreSQL queries and added Redis caching for hot reads.",
        feedback: "Clear root-cause analysis.",
        score: 78,
      },
      {
        id: 12,
        interview_id: 1,
        question_index: 2,
        question_text:
          "Tell me about a time you disagreed on system architecture.",
        user_answer:
          "Compared trade-offs in a short RFC and ran a benchmark before deciding.",
        feedback: "Good objective approach.",
        score: 70,
      },
    ],
  },
  {
    id: 2,
    user_id: 1,
    target_role: "Full-Stack Software Engineer",
    max_questions: 8,
    question_count: 8,
    status: "completed",
    overall_score: 82,
    summary:
      "Stronger STAR structure and clearer ownership across frontend and API boundaries.",
    started_at: "2026-12-07T14:00:00.000Z",
    completed_at: "2026-12-07T14:24:00.000Z",
    turns: [
      {
        id: 21,
        interview_id: 2,
        question_index: 1,
        question_text:
          "Walk me through a feature you shipped end-to-end under a tight deadline.",
        user_answer:
          "Scoped an MVP release, shipped core auth and dashboard first, then iterated.",
        feedback: "Well-paced prioritization.",
        score: 84,
      },
      {
        id: 22,
        interview_id: 2,
        question_index: 2,
        question_text:
          "How do you handle shifting product requirements mid-sprint?",
        user_answer:
          "Aligned with stakeholders on impact and swapped lower-priority tasks.",
        feedback: "Calm and structured.",
        score: 80,
      },
    ],
  },
  {
    id: 3,
    user_id: 1,
    target_role: "Software Engineer",
    max_questions: 8,
    question_count: 8,
    status: "completed",
    overall_score: 89,
    summary:
      "Concise Situation/Task setup with measurable outcomes in every response.",
    started_at: "2026-12-12T16:30:00.000Z",
    completed_at: "2026-12-12T16:51:00.000Z",
    turns: [
      {
        id: 31,
        interview_id: 3,
        question_index: 1,
        question_text:
          "Tell me about a production bug you diagnosed under pressure.",
        user_answer:
          "Traced race condition via structured logs, deployed hotfix, added integration test.",
        feedback: "Strong ownership and follow-through.",
        score: 91,
      },
      {
        id: 32,
        interview_id: 3,
        question_index: 2,
        question_text:
          "Describe a technical decision you would make differently today.",
        user_answer:
          "Would introduce contract tests earlier between services to catch schema drift.",
        feedback: "Reflective and concrete.",
        score: 87,
      },
    ],
  },
];

export default function AnalyticsPage() {
  return (
    <AppShell>
      <AnalyticsPanel interviews={SAMPLE_INTERVIEWS} />
    </AppShell>
  );
}
