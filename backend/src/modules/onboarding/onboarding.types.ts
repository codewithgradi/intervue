export interface TourStatusResponse {
  userId: number;
  hasCompletedTour: boolean;
  tourCompletedAt: Date | null;
}

export interface UpdateTourBody {
  completed: boolean;
}
