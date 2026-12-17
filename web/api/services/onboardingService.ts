import { apiClient } from "@/api/client/apiClient";

export interface TourStatus {
  userId: number;
  hasCompletedTour: boolean;
  tourCompletedAt: string | null;
}

export const onboardingService = {
  async getTourStatus(): Promise<TourStatus> {
    return apiClient.get<TourStatus>("/api/onboarding/tour");
  },

  async completeTour(): Promise<TourStatus> {
    return apiClient.patch<TourStatus>("/api/onboarding/tour/complete");
  },

  async setTourCompleted(completed: boolean): Promise<TourStatus> {
    return apiClient.patch<TourStatus>("/api/onboarding/tour", {
      completed,
    });
  },
};
