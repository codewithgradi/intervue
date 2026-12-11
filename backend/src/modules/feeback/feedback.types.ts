export interface TurnFeedbackResult {
  turnId: number;
  interviewId: number;
  questionIndex: number;
  score: number;
  feedback: string;
  alreadyEvaluated?: boolean;
}

export interface OverallFeedbackResult {
  interviewId: number;
  overallScore: number;
  overallFeedback: string;
  totalTurnsEvaluated: number;
  alreadyEvaluated?: boolean;
}

export interface LlmTurnEvaluation {
  score: number;
  feedback: string;
}

export interface LlmOverallEvaluation {
  overallScore: number;
  overallFeedback: string;
}
