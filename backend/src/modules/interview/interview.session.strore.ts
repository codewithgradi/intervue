import { createClient } from "redis";

export interface InterviewTurn {
  questionIndex: number;
  questionText: string;
  userTranscript?: string;
  askedAt: string;
  answeredAt?: string;
}

export interface InterviewSession {
  sessionId: string;
  userId: string;
  role: string;
  roleLevel: string;
  maxQuestions: number;
  status: "in_progress" | "completed" | "abandoned";
  finalizing?: boolean;
  turns: InterviewTurn[];
}

const SESSION_TTL_SECONDS = 60 * 60; // 1 hour auto-cleanup for abandoned sessions

export const redisClient = createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379",
});

redisClient.on("error", (err) => console.error("Redis Client Error:", err));

export async function connectRedis(): Promise<void> {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
}

function sessionKey(sessionId: string): string {
  return `interview:session:${sessionId}`;
}

export async function getSession(
  sessionId: string,
): Promise<InterviewSession | null> {
  const raw = await redisClient.get(sessionKey(sessionId));
  if (!raw) return null;
  return JSON.parse(raw) as InterviewSession;
}

export async function saveSession(session: InterviewSession): Promise<void> {
  await redisClient.set(sessionKey(session.sessionId), JSON.stringify(session), {
    EX: SESSION_TTL_SECONDS,
  });
}

export async function deleteSession(sessionId: string): Promise<void> {
  await redisClient.del(sessionKey(sessionId));
}
