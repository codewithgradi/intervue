import { Router } from "express";
import { feedbackController } from "./feedback.controller.js";

const router = Router();

// Per-turn feedback & score out of 10 (saved on the turn row)
router.post(
  "/:interviewId/turns/:turnId/feedback",
  feedbackController.turnFeedback.bind(feedbackController),
);

// Overall interview feedback & overall score (saved on the interview row)
router.post(
  "/:interviewId/overall-feedback",
  feedbackController.overallFeedback.bind(feedbackController),
);

export default router;
