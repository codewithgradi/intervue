// auth.types.ts
import type { Request } from "express";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}
