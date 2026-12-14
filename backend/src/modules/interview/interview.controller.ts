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
}

export const interviewController = new InterviewController();
