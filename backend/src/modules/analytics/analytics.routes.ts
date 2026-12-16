// src/features/analytics/analytics.routes.ts
import { Router } from "express";
import { AnalyticsController } from "./analytics.controller";
import { PrismaAnalyticsRepository } from "./analytics.repository";
import { AnalyticsService } from "./analytics.service";
import { authenticate } from "../auth/auth.middleware";

const router = Router();

const analyticsRepository = new PrismaAnalyticsRepository();
const analyticsService = new AnalyticsService(analyticsRepository);
const analyticsController = new AnalyticsController(analyticsService);

router.get("/overview", authenticate, analyticsController.getOverview);

export default router;
