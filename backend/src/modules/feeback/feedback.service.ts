import { db } from "../../prisma/db";
import { AppError } from "../interview/interview.service.js";
import type {
  LlmOverallEvaluation,
  LlmTurnEvaluation,
  OverallFeedbackResult,
  TurnFeedbackResult,
} from "./feedback.types";

const OPENROUTER_CHAT_COMPLETIONS_URL =
  "https://openrouter.ai/api/v1/chat/completions";

export class FeedbackService {
  private getOpenRouterConfig() {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new AppError(500, "OPENROUTER_API_KEY is not configured");
    }
    const model = process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini";
    return { apiKey, model };
  }

  private clampScore(value: unknown): number {
    const num = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(num)) {
      throw new AppError(502, "Model returned an invalid numeric score");
    }
    const clamped = Math.max(0, Math.min(10, num));
    return Math.round(clamped);
  }

  private parseJsonObject<T>(rawContent: string): T {
    const cleaned = rawContent
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    try {
      return JSON.parse(cleaned) as T;
    } catch {
      throw new AppError(502, "Failed to parse JSON evaluation from LLM");
    }
  }

  private async callOpenRouterJson<T>(
    systemPrompt: string,
    userPrompt: string,
  ): Promise<T> {
    const { apiKey, model } = this.getOpenRouterConfig();

    const response = await fetch(OPENROUTER_CHAT_COMPLETIONS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.APP_URL || "http://localhost:9000",
        "X-Title": "Intervue AI",
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 450,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new AppError(
        502,
        `OpenRouter error (${response.status}): ${errorBody}`,
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new AppError(502, "OpenRouter returned an empty evaluation");
    }

    return this.parseJsonObject<T>(content);
  }

  async hasTurnBeenEvaluated(
    userId: number,
    interviewId: number,
    turnId: number,
  ): Promise<boolean> {
    const interview = await db.orm.public.Interview.where({
      id: interviewId,
      userId,
    }).first();

    if (!interview) {
      return false;
    }

    const turn = await db.orm.public.InterviewTurn.where({
      id: turnId,
      interviewId,
    }).first();

    if (!turn) {
      return false;
    }

    return (
      typeof turn.score === "number" &&
      Number.isFinite(turn.score) &&
      Boolean(turn.feedback?.trim())
    );
  }

  async hasInterviewBeenEvaluated(
    userId: number,
    interviewId: number,
  ): Promise<boolean> {
    const interview = await db.orm.public.Interview.where({
      id: interviewId,
      userId,
    }).first();

    if (!interview) {
      return false;
    }

    return (
      typeof interview.overallScore === "number" &&
      Number.isFinite(interview.overallScore) &&
      Boolean(interview.summary?.trim())
    );
  }

  async getInterviewWithTurns(userId: number, interviewId: number) {
    const interview = await db.orm.public.Interview.where({
      id: interviewId,
      userId,
    }).first();

    if (!interview) {
      throw new AppError(404, "Interview not found for current user");
    }

    const rawTurns = await db.orm.public.InterviewTurn.where({ interviewId })
      .orderBy((t) => t.questionIndex.asc())
      .all();

    const turns = [...rawTurns].sort(
      (a, b) => a.questionIndex - b.questionIndex,
    );

    return {
      id: interview.id,
      user_id: interview.userId,
      target_role: interview.targetRole,
      max_questions: interview.maxQuestions,
      question_count: interview.questionCount,
      status: interview.status,
      overall_score: interview.overallScore ?? null,
      summary: interview.summary ?? "",
      started_at: interview.startedAt ? interview.startedAt.toISOString() : "",
      completed_at: interview.completedAt
        ? interview.completedAt.toISOString()
        : "",
      turns: turns.map((t) => ({
        id: t.id,
        interview_id: t.interviewId,
        question_index: t.questionIndex,
        question_text: t.questionText,
        user_answer: t.userAnswer ?? "",
        feedback: t.feedback ?? null,
        score: t.score ?? null,
      })),
    };
  }

  async generateTurnFeedback(
    userId: number,
    interviewId: number,
    turnId: number,
  ): Promise<TurnFeedbackResult> {
    const interview = await db.orm.public.Interview.where({
      id: interviewId,
      userId,
    }).first();

    if (!interview) {
      throw new AppError(404, "Interview not found for current user");
    }

    const turn = await db.orm.public.InterviewTurn.where({
      id: turnId,
      interviewId,
    }).first();

    if (!turn) {
      throw new AppError(404, "Interview turn not found");
    }

    const existingFeedback = turn.feedback?.trim() ?? "";
    if (
      typeof turn.score === "number" &&
      Number.isFinite(turn.score) &&
      existingFeedback
    ) {
      return {
        turnId: turn.id,
        interviewId: interview.id,
        questionIndex: turn.questionIndex,
        score: turn.score,
        feedback: existingFeedback,
        alreadyEvaluated: true,
      };
    }

    const answerText = (turn.userAnswer ?? "").trim();
    if (!answerText) {
      throw new AppError(
        400,
        "Cannot generate feedback for an unanswered turn",
      );
    }

    const systemPrompt = [
      "You are a technical and behavioral interview evaluator.",
      "Evaluate the candidate's answer to a single interview question.",
      "Questions that are not behavioral questions should not be judged based on STAR method",
      'Return ONLY valid JSON with keys: "score" (number from 0 to 10) and "feedback" (concise, actionable feedback covering strengths, gaps, and how to improve).',
    ].join(" ");

    const userPrompt = [
      `Target Role: ${interview.targetRole}`,
      `Question ${turn.questionIndex}: ${turn.questionText}`,
      `Candidate Answer: ${answerText}`,
    ].join("\n\n");

    const evaluation = await this.callOpenRouterJson<LlmTurnEvaluation>(
      systemPrompt,
      userPrompt,
    );

    const score = this.clampScore(evaluation.score);
    const feedback = (evaluation.feedback ?? "").trim();

    if (!feedback) {
      throw new AppError(502, "Model returned empty turn feedback");
    }

    await db.orm.public.InterviewTurn.where({
      id: turn.id,
      interviewId: interview.id,
    }).update({
      score,
      feedback,
    });

    return {
      turnId: turn.id,
      interviewId: interview.id,
      questionIndex: turn.questionIndex,
      score,
      feedback,
      alreadyEvaluated: false,
    };
  }

  async generateOverallFeedback(
    userId: number,
    interviewId: number,
  ): Promise<OverallFeedbackResult> {
    const interview = await db.orm.public.Interview.where({
      id: interviewId,
      userId,
    }).first();

    if (!interview) {
      throw new AppError(404, "Interview not found for current user");
    }

    const rawTurns = await db.orm.public.InterviewTurn.where({ interviewId })
      .orderBy((t) => t.questionIndex.asc())
      .all();

    const turns = [...rawTurns].sort(
      (a, b) => a.questionIndex - b.questionIndex,
    );

    if (!turns.length) {
      throw new AppError(400, "No turns found for this interview");
    }

    const existingSummary = interview.summary?.trim() ?? "";
    if (
      typeof interview.overallScore === "number" &&
      Number.isFinite(interview.overallScore) &&
      existingSummary
    ) {
      return {
        interviewId: interview.id,
        overallScore: interview.overallScore,
        overallFeedback: existingSummary,
        totalTurnsEvaluated: turns.length,
        alreadyEvaluated: true,
      };
    }

    const transcriptBlock = turns
      .map((t) => {
        const turnScoreLine =
          typeof t.score === "number" ? `Turn Score: ${t.score}/10\n` : "";
        const turnFeedbackLine = t.feedback
          ? `Turn Feedback: ${t.feedback}\n`
          : "";
        return [
          `Q${t.questionIndex}: ${t.questionText}`,
          `Answer: ${t.userAnswer?.trim() || "(no answer recorded)"}`,
          `${turnScoreLine}${turnFeedbackLine}`.trim(),
        ]
          .filter(Boolean)
          .join("\n");
      })
      .join("\n\n---\n\n");

    const numericScores = turns
      .map((t) => t.score)
      .filter((s): s is number => typeof s === "number" && Number.isFinite(s));

    const averageTurnScore =
      numericScores.length > 0
        ? Math.round(
            numericScores.reduce((acc, s) => acc + s, 0) / numericScores.length,
          )
        : null;

    const systemPrompt = [
      "You are a senior hiring manager and interview evaluator.",
      "Review all questions and answers from a candidate's interview session.",
      'Return ONLY valid JSON with keys: "overallScore" (integer from 0 to 10) and "overallFeedback" (clear summary of overall performance, key strengths, recurring weaknesses, and top next steps).',
    ].join(" ");

    const userPrompt = [
      `Target Role: ${interview.targetRole}`,
      averageTurnScore !== null
        ? `Average Per-Turn Score: ${averageTurnScore}/10`
        : "Per-turn scores not yet calculated.",
      `Interview Transcript:\n${transcriptBlock}`,
    ].join("\n\n");

    const evaluation = await this.callOpenRouterJson<LlmOverallEvaluation>(
      systemPrompt,
      userPrompt,
    );

    const overallScore =
      averageTurnScore !== null
        ? Math.round(
            (averageTurnScore + this.clampScore(evaluation.overallScore)) / 2,
          )
        : this.clampScore(evaluation.overallScore);

    const overallFeedback = (evaluation.overallFeedback ?? "").trim();
    if (!overallFeedback) {
      throw new AppError(502, "Model returned empty overall feedback");
    }

    await db.orm.public.Interview.where({
      id: interview.id,
      userId,
    }).update({
      overallScore,
      summary: overallFeedback,
    });

    const refreshedInterview = await db.orm.public.Interview.where({
      id: interview.id,
      userId,
    }).first();

    const persistedScore =
      typeof refreshedInterview?.overallScore === "number" &&
      Number.isFinite(refreshedInterview.overallScore)
        ? refreshedInterview.overallScore
        : overallScore;

    const persistedSummary =
      refreshedInterview?.summary?.trim() || overallFeedback;

    return {
      interviewId: interview.id,
      overallScore: persistedScore,
      overallFeedback: persistedSummary,
      totalTurnsEvaluated: turns.length,
      alreadyEvaluated: false,
    };
  }
}

export const feedbackService = new FeedbackService();
