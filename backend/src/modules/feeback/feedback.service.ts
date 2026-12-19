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

const MAX_BUDGET_RETRIES = 2;
const MAX_RETRY_DELAY_MS = 12_000;

const MAX_QUESTION_CHARS = 180;
const MAX_ANSWER_CHARS = 350;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clip(value: string, max: number) {
  const clean = value.trim();
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}

function parseRetryAfterMs(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.min(seconds * 1000, MAX_RETRY_DELAY_MS);
  }
  const timestamp = Date.parse(headerValue);
  if (!Number.isNaN(timestamp)) {
    const diff = timestamp - Date.now();
    if (diff > 0) return Math.min(diff, MAX_RETRY_DELAY_MS);
  }
  return null;
}

export class FeedbackService {
  private inFlightTurnEvaluations = new Map<
    string,
    Promise<TurnFeedbackResult>
  >();
  private inFlightOverallEvaluations = new Map<
    string,
    Promise<OverallFeedbackResult>
  >();

  private getOpenRouterConfig(scope: "turn" | "overall") {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new AppError(500, "OPENROUTER_API_KEY is not configured");
    }

    const defaultModel = process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini";
    const model =
      scope === "turn"
        ? process.env.OPENROUTER_FEEDBACK_MODEL || defaultModel
        : process.env.OPENROUTER_OVERALL_MODEL || defaultModel;

    const maxTokens =
      scope === "turn"
        ? Number(process.env.OPENROUTER_FEEDBACK_MAX_TOKENS || 220)
        : Number(process.env.OPENROUTER_OVERALL_MAX_TOKENS || 250);

    return {
      apiKey,
      model,
      maxTokens: Number.isFinite(maxTokens) && maxTokens > 0 ? maxTokens : 220,
    };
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
    scope: "turn" | "overall" = "turn",
  ): Promise<T> {
    const { apiKey, model, maxTokens } = this.getOpenRouterConfig(scope);

    for (let attempt = 0; attempt <= MAX_BUDGET_RETRIES; attempt++) {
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
          max_tokens: maxTokens,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(25_000),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };

        const content = data.choices?.[0]?.message?.content;
        if (!content) {
          throw new AppError(502, "OpenRouter returned an empty evaluation");
        }

        return this.parseJsonObject<T>(content);
      }

      const errorBody = await response.text();
      const isWeightExceedsBudget =
        response.status === 402 && errorBody.includes("weight_exceeds_budget");

      if (isWeightExceedsBudget) {
        throw new AppError(
          402,
          "OpenRouter credit balance is too low for this evaluation request. Add credits or shorten answers.",
        );
      }

      const isRetryableBudget =
        response.status === 429 ||
        (response.status === 402 &&
          errorBody.includes("in_flight_budget_exhausted"));

      if (isRetryableBudget && attempt < MAX_BUDGET_RETRIES) {
        const retryAfterMs = parseRetryAfterMs(
          response.headers.get("retry-after"),
        );
        const backoffMs = retryAfterMs ?? 1_500 * (attempt + 1);
        await sleep(backoffMs);
        continue;
      }

      throw new AppError(
        isRetryableBudget ? 429 : 502,
        `OpenRouter error (${response.status}): ${errorBody}`,
      );
    }

    throw new AppError(429, "OpenRouter in-flight budget exhausted");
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
    const key = `${userId}:${interviewId}:${turnId}`;
    const existing = this.inFlightTurnEvaluations.get(key);
    if (existing) {
      return existing;
    }

    const promise = this.runTurnFeedback(userId, interviewId, turnId).finally(
      () => {
        this.inFlightTurnEvaluations.delete(key);
      },
    );

    this.inFlightTurnEvaluations.set(key, promise);
    return promise;
  }

  private async runTurnFeedback(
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
      `Question ${turn.questionIndex}: ${clip(turn.questionText, MAX_QUESTION_CHARS)}`,
      `Candidate Answer: ${clip(answerText, MAX_ANSWER_CHARS)}`,
    ].join("\n\n");

    const evaluation = await this.callOpenRouterJson<LlmTurnEvaluation>(
      systemPrompt,
      userPrompt,
      "turn",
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
    const key = `${userId}:${interviewId}`;
    const existing = this.inFlightOverallEvaluations.get(key);
    if (existing) {
      return existing;
    }

    const promise = this.runOverallFeedback(userId, interviewId).finally(() => {
      this.inFlightOverallEvaluations.delete(key);
    });

    this.inFlightOverallEvaluations.set(key, promise);
    return promise;
  }

  private async runOverallFeedback(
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
        const scorePart = typeof t.score === "number" ? ` (${t.score}/10)` : "";
        const answer = t.userAnswer?.trim()
          ? clip(t.userAnswer, MAX_ANSWER_CHARS)
          : "(no answer)";
        return `Q${t.questionIndex}${scorePart}: ${clip(t.questionText, MAX_QUESTION_CHARS)} -> ${answer}`;
      })
      .join("\n");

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

    let overallScore: number;
    let overallFeedback: string;

    try {
      const evaluation = await this.callOpenRouterJson<LlmOverallEvaluation>(
        systemPrompt,
        userPrompt,
        "overall",
      );

      overallScore =
        averageTurnScore !== null
          ? Math.round(
              (averageTurnScore + this.clampScore(evaluation.overallScore)) / 2,
            )
          : this.clampScore(evaluation.overallScore);

      overallFeedback = (evaluation.overallFeedback ?? "").trim();
      if (!overallFeedback) {
        throw new AppError(502, "Model returned empty overall feedback");
      }
    } catch (err) {
      if (err instanceof AppError && err.statusCode === 402) {
        overallScore = averageTurnScore ?? 0;
        const turnNotes = turns
          .filter((t) => t.feedback?.trim())
          .map((t) => `Q${t.questionIndex}: ${clip(t.feedback!, 140)}`)
          .join(" ");
        overallFeedback = turnNotes
          ? `Summary generated from saved turn evaluations (credits low): ${turnNotes}`
          : "Summary unavailable due to OpenRouter credit limits. Add credits to run full LLM evaluation.";
      } else {
        throw err;
      }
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
