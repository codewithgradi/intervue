export interface TourStep {
  id: string;
  target: string;
  title: string;
  description: string;
}

export const INTERVUE_TOUR_STEPS: TourStep[] = [
  {
    id: "start-interview",
    target: "start-interview",
    title: "Start a mock interview",
    description:
      "Choose your target role and launch a practice session to get structured feedback.",
  },
  {
    id: "dashboard-stats",
    target: "dashboard-stats",
    title: "Track your progress",
    description:
      "Monitor completed sessions, your average score, and your current target role at a glance.",
  },
  {
    id: "recent-sessions",
    target: "recent-sessions",
    title: "Review recent sessions",
    description:
      "Open any session to inspect question answers, scores, and evaluation summaries.",
  },
  {
    id: "nav-analytics",
    target: "nav-analytics",
    title: "Explore Analytics",
    description:
      "Filter by timeframe to check score trends, answered questions, and role breakdowns.",
  },
  {
    id: "nav-profile",
    target: "nav-profile",
    title: "Manage Profile & Archive",
    description:
      "Update your skills and target role, browse your full interview history, or replay this tour.",
  },
];
