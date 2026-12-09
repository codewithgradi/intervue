import type { NextFunction, Request, Response } from "express";
import type { AuthRequest } from "./auth.types";
import { Unauthorized } from "../../shared/errors/custom-errors";
import { verifyToken } from "../../shared/utils/jwt";
import authService from "./auth.service";

const getBearerToken = (authHeader: string | undefined) => {
  if (!authHeader) return;

  const [schema, token] = authHeader.trim().split(/\s+/);

  if (schema !== "Bearer" || !token) return;

  return token;
};
export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  const token = getBearerToken(req.headers.authorization);

  if (!token) throw new Unauthorized("Access denied: please login");

  try {
    const { userId, iat } = verifyToken(token);

    const user = await authService.getUser(userId);

    if (!user) throw new Unauthorized("invalid token");

    if (
      user.lastLogedOutAt &&
      iat < Math.round(user.lastLogedOutAt.getTime() / 1000)
    )
      throw new Unauthorized("Unauthorized");

    req.user = { id: user.id, name: user.name!, email: user.email };

    next();
  } catch (error) {
    throw new Unauthorized("invalid token");
  }
};
