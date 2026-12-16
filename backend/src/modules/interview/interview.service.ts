import crypto from "node:crypto";
import { db } from "../../prisma/db";
import {
  deleteSession,
  getSession,
  saveSession,
  type InterviewSession,
  type InterviewTurn,
} from "../interview/interview.session.strore";
import type { StartInterviewServiceInput } from "./interview.schema.js";
import { NotFound, Unauthorized } from "../../shared/errors/custom-errors";
export interface GetUserInterviewsOptions {
  page?: number;
  limit?: number;
}

interface NextQuestionContext {
  role: string;
  roleLevel: string;
  history: InterviewTurn[];
  questionNumber: number;
  maxQuestions: number;
}

export interface TurnAnswerInput {
  transcript: string;
}

export class InterviewService {
  async startInterview(input: StartInterviewServiceInput) {
    const sessionId = crypto.randomUUID();
    const roleLevel = input.roleLevel || "junior";

    const firstQuestion = await this.generateNextQuestion({
      role: input.role,
      roleLevel,
      history: [],
      questionNumber: 1,
      maxQuestions: input.maxQuestions,
    });

    const session: InterviewSession = {
      sessionId,
      userId: input.userId,
      role: input.role,
      roleLevel,
      maxQuestions: input.maxQuestions,
      status: "in_progress",
      turns: [
        {
          questionIndex: 1,
          questionText: firstQuestion,
          askedAt: new Date().toISOString(),
        },
      ],
    };

    await saveSession(session);

    return {
      sessionId,
      completed: false,
      questionIndex: 1,
      maxQuestions: input.maxQuestions,
      roleLevel,
      questionText: firstQuestion,
    };
  }

  async submitTurn(sessionId: string, input: TurnAnswerInput) {
    const transcript = input.transcript?.trim();
    if (!transcript) {
      throw new AppError(400, "Answer transcript is required");
    }

    const session = await getSession(sessionId);
    if (!session || session.status !== "in_progress") {
      throw new AppError(404, "Active session not found or expired");
    }

    const activeTurn = session.turns[session.turns.length - 1];
    if (!activeTurn) {
      throw new AppError(400, "No active question turn found in session");
    }

    activeTurn.userTranscript = transcript;
    activeTurn.answeredAt = new Date().toISOString();

    if (session.turns.length >= session.maxQuestions) {
      const interviewId = await this.persistInterviewToDb(session, "completed");
      return {
        completed: true,
        transcript,
        totalQuestionsAnswered: session.turns.length,
        interviewId,
      };
    }

    const nextQuestionNumber = session.turns.length + 1;
    const roleLevel = session.roleLevel || "junior";

    const nextQuestion = await this.generateNextQuestion({
      role: session.role,
      roleLevel,
      history: session.turns,
      questionNumber: nextQuestionNumber,
      maxQuestions: session.maxQuestions,
    });

    session.turns.push({
      questionIndex: nextQuestionNumber,
      questionText: nextQuestion,
      askedAt: new Date().toISOString(),
    });

    await saveSession(session);

    return {
      completed: false,
      transcript,
      questionIndex: nextQuestionNumber,
      maxQuestions: session.maxQuestions,
      roleLevel,
      questionText: nextQuestion,
    };
  }

  async endInterview(sessionId: string) {
    const session = await getSession(sessionId);
    if (!session) {
      throw new AppError(404, "Session not found or expired");
    }

    if (session.status === "completed") {
      return {
        completed: true,
        alreadySaved: true,
      };
    }

    const answeredTurns = session.turns.filter((t) =>
      Boolean(t.userTranscript),
    );
    const interviewId = await this.persistInterviewToDb(session, "ended_early");

    return {
      completed: true,
      totalQuestionsAnswered: answeredTurns.length,
      interviewId,
    };
  }

  private async persistInterviewToDb(
    session: InterviewSession,
    status: "completed" | "ended_early",
  ): Promise<number> {
    if (session.finalizing) {
      throw new AppError(409, "Session is already being finalized");
    }

    session.finalizing = true;
    session.status = "completed";
    await saveSession(session);

    const userId = Number(session.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError(400, "Invalid userId for interview persistence");
    }

    const turnsToSave =
      status === "ended_early"
        ? session.turns.filter((t) => Boolean(t.userTranscript))
        : session.turns;

    const startedAt = session.turns[0]?.askedAt
      ? new Date(session.turns[0].askedAt)
      : new Date();
    const completedAt = new Date();

    const interviewId = await db.transaction(async (tx) => {
      const created = await tx.orm.public.Interview.create({
        userId,
        targetRole: session.role,
        maxQuestions: session.maxQuestions,
        questionCount: turnsToSave.length,
        status,
        startedAt,
        completedAt,
      });

      for (const turn of turnsToSave) {
        await tx.orm.public.InterviewTurn.create({
          interviewId: created.id,
          questionIndex: turn.questionIndex,
          questionText: turn.questionText,
          userAnswer: turn.userTranscript ?? "",
          askedAt: turn.askedAt ? new Date(turn.askedAt) : null,
          answeredAt: turn.answeredAt ? new Date(turn.answeredAt) : null,
        });
      }

      return created.id;
    });

    await deleteSession(session.sessionId);
    return interviewId;
  }

  private async generateNextQuestion(
    ctx: NextQuestionContext,
  ): Promise<string> {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new AppError(500, "OPENROUTER_API_KEY is not configured");
    }

    const model = process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini";

    const formattedHistory = ctx.history
      .map(
        (turn) =>
          `Q${turn.questionIndex}: ${turn.questionText}\nCandidate Answer: ${
            turn.userTranscript ?? "(no answer recorded)"
          }`,
      )
      .join("\n\n");

    const systemPrompt = [
      `You are conducting a spoken voice interview for a ${ctx.roleLevel} "${ctx.role}".`,
      `Calibrate question depth and expectations for a ${ctx.roleLevel} candidate.`,
      `If the role is a junior roles include data structure and algorithm questions`,
      `Question you derive should be a behavioral, data strutures and algorithms, programing and system design , they should be a mix of all`,
      `This is question ${ctx.questionNumber} of ${ctx.maxQuestions}.`,
      "Ask ONE clear, concise question designed to be read aloud via text-to-speech.",
      "Do not use markdown formatting, bullet points, code blocks, or emojis.",
      "Do not repeat questions already asked, and ask a relevant follow-up or new topic based on prior answers.",
    ].join(" ");

    const userPrompt =
      ctx.history.length > 0
        ? `Prior Interview Transcript:\n${formattedHistory}\n\nGenerate question ${ctx.questionNumber} for a ${ctx.roleLevel} "${ctx.role}".`
        : `Start the interview with question 1 for a ${ctx.roleLevel} "${ctx.role}".`;

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.APP_URL || "http://localhost:9000",
          "X-Title": "Intervue AI",
        },
        body: JSON.stringify({
          model,
          temperature: 0.7,
          max_tokens: 200,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      },
    );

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

    const question = data.choices?.[0]?.message?.content?.trim();
    if (!question) {
      throw new AppError(
        502,
        "OpenRouter returned an empty interview question",
      );
    }

    return question;
  }



async getAllUserInterviews(
  userId: number,
  options: GetUserInterviewsOptions = {},
) {
  const user = await db.orm.public.User.whereUnique({ id: userId }).first();
  if (!user) throw new Unauthorized("user was not found");

  const page =
    typeof options.page === "number" && Number.isFinite(options.page)
      ? Math.max(1, Math.trunc(options.page))
      : 1;

  const limit =
    typeof options.limit === "number" && Number.isFinite(options.limit)
      ? Math.max(1, Math.min(50, Math.trunc(options.limit)))
      : 5;

  const skip = (page - 1) * limit;

  const allInterviews = await db.orm.public.Interview.all();

  const userInterviews = allInterviews
    .filter((item) => Number(item.userId) === userId)
    .sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (bTime !== aTime) return bTime - aTime;
      return Number(b.id ?? 0) - Number(a.id ?? 0);
    });

  const total = userInterviews.length;
  const interviews = userInterviews.slice(skip, skip + limit);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    interviews,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

  async getSingleInterview(userId: number, sessionId: number) {
    const user = await db.orm.public.User.whereUnique({ id: userId }).first();
    if (!user) throw new Unauthorized("user was not found");

    const interview = await db.orm.public.Interview.whereUnique({
      id: sessionId,
    }).first();
    if (!interview) throw new NotFound("interview was not found");

    return { interview };
  }
}

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const interviewService = new InterviewService();
