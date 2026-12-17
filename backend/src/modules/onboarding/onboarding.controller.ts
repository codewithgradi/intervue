import type { Response, NextFunction } from "express";
import type { AuthRequest } from "../auth/auth.types";
import type { UpdateTourBody } from "./onboarding.types";
import { getTourStatus, updateTourStatus } from "./onboarding.service";

export async function getTourStatusHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const result = await getTourStatus(userId);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function completeTourHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const result = await updateTourStatus(userId, true);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function updateTourStatusHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { completed } = req.body as UpdateTourBody;
    if (typeof completed !== "boolean") {
      return res.status(400).json({ message: "`completed` must be a boolean" });
    }

    const result = await updateTourStatus(userId, completed);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
