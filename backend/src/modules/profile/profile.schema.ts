import { z } from "zod";

const optionalTrimmedString = (max: number) =>
  z.string().trim().max(max).optional().nullable();

export const createProfileSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  headline: optionalTrimmedString(160),
  bio: optionalTrimmedString(1000),
  targetRole: optionalTrimmedString(120),
  experienceYears: z.coerce.number().int().min(0).max(60).optional().nullable(),
  skills: optionalTrimmedString(500),
  location: optionalTrimmedString(120),
  avatarUrl: optionalTrimmedString(500),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  headline: optionalTrimmedString(160),
  bio: optionalTrimmedString(1000),
  targetRole: optionalTrimmedString(120),
  experienceYears: z.coerce.number().int().min(0).max(60).optional().nullable(),
  skills: optionalTrimmedString(500),
  location: optionalTrimmedString(120),
  avatarUrl: optionalTrimmedString(500),
});

export type CreateProfileInput = z.infer<typeof createProfileSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
