import { apiClient } from "../client/apiClient";

export interface LoginRequest {
  email: string;
  password: string;
}
export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
}
export interface LoginResponse {
  success: boolean;
  data: AuthUser;
  accessToken: number;
  refreshToken: string;
  message?: string;
}
export interface AuthUser {
  id: number
  name: string;
  email: string;
  role: string;
  lastLogedOutAt: Date  | null;
}

export const authService = {
  async login(body: LoginRequest): Promise<LoginResponse> {
    return apiClient.post("/api/auth/login", body);
  },
  async logout(): Promise<void> {
    return apiClient.post<void>("/api/auth/logout", {});
  },
  async register(body: RegisterRequest): Promise<void> {
    return apiClient.post("/api/auth/register", body);
  },
  async refresh(refreshToken: string): Promise<LoginResponse> {
    return apiClient.post("/refresh", refreshToken);
  },
};
