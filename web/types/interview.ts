export type InterviewStatus = "in_progress" | "completed";

export interface ProfileRecord {
  id: number;
  user_id: number;
  headline: string | null;
  bio: string | null;
  target_role: string | null;
  experience_years: number | null;
  skills: string | null;
  location: string | null;
  avatar_url: string | null;
}

export interface InterviewTurnRecord {
  id: number;
  interview_id: number;
  question_index: number;
  question_text: string;
  user_answer: string;
  feedback: string | null;
  score: number | null; // 0 - 100
  star_breakdown?: {
    situation: string;
    task: string;
    action: string;
    result: string;
  };
}

export interface InterviewRecord {
  id: number;
  user_id: number;
  target_role: string;
  max_questions: number;
  question_count: number;
  status: InterviewStatus;
  overall_score: number | null;
  summary: string | null;
  started_at: string;
  completed_at: string | null;
  turns: InterviewTurnRecord[];
}
