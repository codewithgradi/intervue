import type { NextFunction, Response } from "express";
import type { AuthRequest } from "../auth/auth.types.js";
import { AppError } from "../interview/interview.service.js";
import { createProfileSchema, updateProfileSchema } from "./profile.schema.js";
import { profileService } from "./profile.service.js";

function resolveUserId(req: AuthRequest): number {
  const rawId =
    (req as unknown as { user?: { id?: string | number } }).user?.id ??
    (req as unknown as { auth?: { userId?: string | number } }).auth?.userId ??
    req.body?.userId ??
    req.query?.userId;

  const userId = Number(rawId);
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new AppError(401, "Authenticated userId is required");
  }
  return userId;
}

export class ProfileController {
  async get(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = resolveUserId(req);
      const data = await profileService.getProfile(userId);

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (err) {
      return next(err);
    }
  }

  async create(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = resolveUserId(req);
      const parsedBody = createProfileSchema.parse(req.body);
      const data = await profileService.createProfile(userId, parsedBody);

      return res.status(201).json({
        success: true,
        data,
      });
    } catch (err) {
      return next(err);
    }
  }

  async update(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = resolveUserId(req);
      const parsedBody = updateProfileSchema.parse(req.body);
      const data = await profileService.updateProfile(userId, parsedBody);

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (err) {
      return next(err);
    }
  }
}

export const profileController = new ProfileController();
