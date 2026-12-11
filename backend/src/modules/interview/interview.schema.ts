import { z } from "zod";

export const startInterviewSchema = z.object({
  userId: z.string().min(1, "userId is required"),
  role: z.string().min(1, "role is required").max(120),
  maxQuestions: z.coerce.number().int().min(1).max(15).optional().default(8),
});

export const sessionIdParamSchema = z.object({
  sessionId: z.string().uuid("sessionId must be a valid UUID"),
});
export const userTranscript = z.object({
  transcript: z.string().trim().min(1),
});

export type StartInterviewInput = z.infer<typeof startInterviewSchema>;
export type UserTranscript = z.infer<typeof userTranscript>;
