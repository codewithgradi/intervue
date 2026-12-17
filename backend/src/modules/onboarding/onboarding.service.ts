import { db } from "../../prisma/db";
import type { TourStatusResponse } from "./onboarding.types";

export async function getTourStatus(
  userId: number,
): Promise<TourStatusResponse> {
  const user = await db.orm.public.User.whereUnique({ id: userId })
    .select("id", "hasCompletedTour", "tourCompletedAt")
    .firstOrThrow();

  return {
    userId: user.id,
    hasCompletedTour: user.hasCompletedTour,
    tourCompletedAt: user.tourCompletedAt,
  };
}

export async function updateTourStatus(
  userId: number,
  completed: boolean,
): Promise<TourStatusResponse> {
  const user = await db.orm.public.User.whereUnique({ id: userId })
    .select("id", "hasCompletedTour", "tourCompletedAt")
    .update({
      hasCompletedTour: completed,
      tourCompletedAt: completed ? new Date() : null,
    });

  if (!user) {
    throw new Error("User not found");
  }

  return {
    userId: user.id,
    hasCompletedTour: user.hasCompletedTour,
    tourCompletedAt: user.tourCompletedAt,
  };
}
