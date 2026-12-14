// feedback.controller.ts
import type { NextFunction, Response } from "express";
import type { AuthRequest } from "../auth/auth.types.js";
import { AppError } from "../interview/interview.service.js";
import {
  interviewIdParamSchema,
  turnFeedbackParamSchema,
} from "./feedback.schema.js";
import { feedbackService } from "./feedback.service.js";

function resolveUserId(req: AuthRequest): number {
  const rawId =
    (req as unknown as { user?: { id?: string | number } }).user?.id ??
    (req as unknown as { auth?: { userId?: string | number } }).auth?.userId ??
    req.body?.userId;

  const userId = Number(rawId);
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new AppError(401, "Authenticated userId is required");
  }
  return userId;
}

export class FeedbackController {
  async getInterviewDetails(
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const userId = resolveUserId(req);
      const { interviewId } = interviewIdParamSchema.parse(req.params);

      const data = await feedbackService.getInterviewWithTurns(
        userId,
        interviewId,
      );

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (err) {
      return next(err);
    }
  }

  async turnFeedback(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = resolveUserId(req);
      const { interviewId, turnId } = turnFeedbackParamSchema.parse(req.params);

      const data = await feedbackService.generateTurnFeedback(
        userId,
        interviewId,
        turnId,
      );

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (err) {
      return next(err);
    }
  }

  async overallFeedback(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = resolveUserId(req);
      const { interviewId } = interviewIdParamSchema.parse(req.params);

      const data = await feedbackService.generateOverallFeedback(
        userId,
        interviewId,
      );

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (err) {
      return next(err);
    }
  }
}

export const feedbackController = new FeedbackController();
