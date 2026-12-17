import { Router } from "express";
import {
  getTourStatusHandler,
  completeTourHandler,
  updateTourStatusHandler,
} from "./onboarding.controller";
import { authenticate } from "../auth/auth.middleware";

const router = Router();

router.use(authenticate);

router.get("/tour", getTourStatusHandler);
router.patch("/tour/complete", completeTourHandler);
router.patch("/tour", updateTourStatusHandler); // supports { completed: false } for Replay Tour

export default router;
