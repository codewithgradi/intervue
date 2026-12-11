import { Router } from "express";
import { feedbackController } from "./feedback.controller.js";
import { authenticate } from "../auth/auth.middleware.js";

const router = Router();

router.use(authenticate);

router.post(
  "/:interviewId/turns/:turnId/feedback",
  feedbackController.turnFeedback.bind(feedbackController),
);

router.post(
  "/:interviewId/overall-feedback",
  feedbackController.overallFeedback.bind(feedbackController),
);

export default router;
