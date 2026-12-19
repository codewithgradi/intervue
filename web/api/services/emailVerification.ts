import { apiClient } from "@/api/client/apiClient";

export interface SendVerificationResponse {
  message: string;
}

export interface VerifyEmailResponse {
  verified: boolean;
  message: string;
}

export const emailVerificationService = {
  async sendVerificationEmail(): Promise<SendVerificationResponse> {
    return apiClient.post<SendVerificationResponse>(
      "/api/email-verification/send",
    );
  },

  async verifyEmail(
    email: string,
    token: string,
  ): Promise<VerifyEmailResponse> {
    const query = new URLSearchParams({ email, token }).toString();
    return apiClient.get<VerifyEmailResponse>(
      `/api/email-verification/verify?${query}`,
    );
  },
};
