import { apiClient } from "@/api/client/apiClient";

export interface FieldValidationError {
  field: string;
  message: string;
}

export interface LoginError {
  success?: boolean;
  message: string;
  errors?: FieldValidationError[];
}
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
  sucess: boolean;
  data: LoginData;
  accessToken: string;
  refreshToken: string;
}
export interface LoginData {
  id: number;
  name: string;
  email: string;
  role: string;
  lastLogedOutAt: Date | null;
}

export const authService = {
  async login(body: LoginRequest): Promise<LoginResponse> {
    return apiClient.post("/api/auth/login", body);
  },
  async logout(): Promise<void> {
    return apiClient.post<void>("/api/auth/logout", {});
  },
  async register(body: RegisterRequest): Promise<LoginResponse> {
    return apiClient.post("/api/auth/register", {
      name: body.name,
      email: body.email,
      password: body.password,
    });
  },
  async refresh(refreshToken: string): Promise<LoginResponse> {
    return apiClient.post("/api/auth/refresh", refreshToken);
  },
};
