import * as z from 'zod';

export const interviewIdParamSchema = z.object({
  interviewId: z.coerce
    .number()
    .int()
    .positive("interviewId must be a positive integer"),
});

export const turnFeedbackParamSchema = z.object({
  interviewId: z.coerce
    .number()
    .int()
    .positive("interviewId must be a positive integer"),
  turnId: z.coerce.number().int().positive("turnId must be a positive integer"),
});

export type InterviewIdParam = z.infer<typeof interviewIdParamSchema>;
export type TurnFeedbackParam = z.infer<typeof turnFeedbackParamSchema>;
