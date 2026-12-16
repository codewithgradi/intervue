import type { NextFunction, Response } from "express";
import { interviewService } from "./interview.service.js";
import {
  sessionIdParamSchema,
  startInterviewSchema,
  userTranscript,
} from "./interview.schema.js";
import type { AuthRequest } from "../auth/auth.types.js";
import { Unauthorized } from "../../shared/errors/custom-errors.js";

export class InterviewController {
  async start(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user?.id) {
        return next(new Unauthorized("Access denied: please login"));
      }

      const parsedBody = startInterviewSchema.parse(req.body);
      const data = await interviewService.startInterview({
        ...parsedBody,
        userId: String(req.user.id),
      });

      return res.status(201).json({
        success: true,
        data,
      });
    } catch (err) {
      return next(err);
    }
  }

  async turn(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { sessionId } = sessionIdParamSchema.parse(req.params);
      const parsedBody = userTranscript.parse(req.body);
      const data = await interviewService.submitTurn(sessionId, parsedBody);

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (err) {
      return next(err);
    }
  }

  async end(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { sessionId } = sessionIdParamSchema.parse(req.params);
      const data = await interviewService.endInterview(sessionId);

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (err) {
      return next(err);
    }
  }
  async getAll(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (typeof userId !== "number") {
        return res.status(401).json({
          success: false,
          message: "Access denied: please login",
        });
      }

      const options: { page?: number; limit?: number } = {};

      if (typeof req.query.page === "string") {
        const parsedPage = Number(req.query.page);
        if (Number.isFinite(parsedPage)) {
          options.page = parsedPage;
        }
      }

      if (typeof req.query.limit === "string") {
        const parsedLimit = Number(req.query.limit);
        if (Number.isFinite(parsedLimit)) {
          options.limit = parsedLimit;
        }
      }

      const data = await interviewService.getAllUserInterviews(userId, options);

      return res.status(200).json({
        success: true,
        ...data,
      });
    } catch (err) {
      return next(err);
    }
  }

  async getOne(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Access denied: please login",
        });
      }

      const rawId = req.params.sessionId ?? req.params.id;
      const sessionId = Number(rawId);

      if (!Number.isInteger(sessionId) || sessionId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid interview session id",
        });
      }

      const result = await interviewService.getSingleInterview(
        userId,
        sessionId,
      );

      return res.status(200).json({
        success: true,
        ...result,
      });
    } catch (err) {
      return next(err);
    }
  }
}

export const interviewController = new InterviewController();
