import { type NextFunction, type Response } from "express";
import { type AuthRequest } from "../auth/auth.types";
import { AnalyticsService } from "./analytics.service";
import { type AnalyticsRange } from "./analytics.types";

const VALID_RANGES: AnalyticsRange[] = ["7d", "30d", "90d", "all"];

export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  private parseRange(rawRange: unknown): AnalyticsRange {
    if (
      typeof rawRange === "string" &&
      VALID_RANGES.includes(rawRange as AnalyticsRange)
    ) {
      return rawRange as AnalyticsRange;
    }
    return "30d";
  }

  public getOverview = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const rawUserId = req.user?.id;
      const userId =
        typeof rawUserId === "string" ? Number(rawUserId) : rawUserId;

      if (
        typeof userId !== "number" ||
        !Number.isInteger(userId) ||
        userId <= 0
      ) {
        res
          .status(401)
          .json({ message: "Unauthorized: valid user id missing on request" });
        return;
      }

      const range = this.parseRange(req.query.range);
      const overview = await this.analyticsService.getOverview(userId, range);

      res.status(200).json({ sucess:true,data: overview });
    } catch (error) {
      next(error);
    }
  };
}
