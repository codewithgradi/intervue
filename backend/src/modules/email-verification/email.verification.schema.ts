import { z } from "zod";

export const verifyEmailSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email is required"),
  token: z.string().trim().min(32, "Invalid verification token"),
});

export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
