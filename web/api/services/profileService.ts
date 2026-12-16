import { apiClient } from "../client/apiClient";

export interface ProfileUser {
  id: number;
  email: string;
  name: string;
  role: string;
  subscription: string;
  createdAt: string;
}

export interface ProfileRecord {
  id: number;
  userId: number;
  name?: string | null;
  headline: string | null;
  bio: string | null;
  targetRole: string | null;
  experienceYears: number | null;
  skills: string | null;
  location: string | null;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProfileInput {
  name?: string;
  headline?: string | null;
  bio?: string | null;
  targetRole?: string | null;
  experienceYears?: number | null;
  skills?: string | null;
  location?: string | null;
  avatarUrl?: string | null;
}

export type UpdateProfileInput = CreateProfileInput;

export interface ProfileResponseData {
  userId?: number;
  user?: ProfileUser | null;
  profile: ProfileRecord | null;
}

export interface GetProfileResponse {
  success?: boolean;
  message?: string;
  data: ProfileResponseData;
}

export const authService = {
  async me(): Promise<GetProfileResponse> {
    return apiClient.get("/api/profile/me");
  },
  async onBoard(body: CreateProfileInput): Promise<GetProfileResponse> {
    return apiClient.post("/api/profile", body);
  },
  async patch(body: UpdateProfileInput): Promise<GetProfileResponse> {
    return apiClient.patch("/api/profile", body);
  },
  async put(body: UpdateProfileInput): Promise<GetProfileResponse> {
    return apiClient.put("/api/profile", body);
  },
};
