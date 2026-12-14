import { z } from "zod";

export const roleLevelSchema = z
  .enum(["junior", "intermediate", "senior"])
  .default("junior");

export const startInterviewSchema = z.object({
  role: z.string().min(1, "role is required").max(120),
  roleLevel: roleLevelSchema.optional().default("junior"),
  maxQuestions: z.coerce.number().int().min(1).max(15).optional().default(8),
});

export const sessionIdParamSchema = z.object({
  sessionId: z.string().uuid("sessionId must be a valid UUID"),
});

export const userTranscript = z.object({
  transcript: z.string().trim().min(1),
});

export type RoleLevel = z.infer<typeof roleLevelSchema>;
export type StartInterviewBody = z.infer<typeof startInterviewSchema>;

export interface StartInterviewServiceInput extends StartInterviewBody {
  userId: string;
}

export type UserTranscript = z.infer<typeof userTranscript>;
