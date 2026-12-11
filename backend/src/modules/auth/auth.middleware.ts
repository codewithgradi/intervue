// auth.middleware.ts
import type { NextFunction, Response } from "express";
import type { AuthRequest } from "./auth.types";
import { Unauthorized } from "../../shared/errors/custom-errors";
import { verifyAccessToken } from "../../shared/utils/jwt";
import authService from "./auth.service";

const getBearerToken = (authHeader: string | undefined) => {
  if (!authHeader) return;
  const [schema, token] = authHeader.trim().split(/\s+/);
  if (schema !== "Bearer" || !token) return;
  return token;
};

export const authenticate = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
) => {
  const token = getBearerToken(req.headers.authorization);
  if (!token) {
    return next(new Unauthorized("Access denied: please login"));
  }

  try {
    const { userId, iat } = verifyAccessToken(token);
    const user = await authService.getUser(userId);

    if (!user) {
      return next(new Unauthorized("invalid token"));
    }

    if (
      user.lastLogedOutAt &&
      iat < Math.round(user.lastLogedOutAt.getTime() / 1000)
    ) {
      return next(new Unauthorized("Unauthorized"));
    }

    req.user = { id: user.id, name: user.name ?? "", email: user.email };
    return next();
  } catch {
    return next(new Unauthorized("invalid or expired access token"));
  }
};
