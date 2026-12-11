import type { NextFunction, Request, Response } from "express";
import { interviewService } from "./interview.service.js";
import {
  sessionIdParamSchema,
  startInterviewSchema,
  userTranscript,
} from "./interview.schema.js";
import type { AuthRequest } from "../auth/auth.types.js";

export class InterviewController {
  async start(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const parsedBody = startInterviewSchema.parse(req.body);
      const data = await interviewService.startInterview(parsedBody);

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
