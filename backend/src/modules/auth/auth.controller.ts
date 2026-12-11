// auth.controller.ts
import type { Request, Response } from "express";
import authService from "./auth.service";
import type { AuthRequest } from "./auth.types";
import { loginSchema, refreshTokenSchema, registerSchema } from "./auth.schema.";

type AuthServiceType = typeof authService;

class AuthController {
  constructor(private authService: AuthServiceType) {}

  async me(req: AuthRequest, res: Response) {
    return res.status(200).json({ success: true, data: req.user });
  }

  async logout(req: AuthRequest, res: Response) {
    const refreshToken =
      typeof req.body?.refreshToken === "string"
        ? req.body.refreshToken
        : undefined;
    await this.authService.logout(req.user!.id, refreshToken);
    return res.status(200).json({ success: true });
  }

  async destroy(req: AuthRequest, res: Response) {
    await this.authService.deleteUser(req.user!.id);
    return res.status(204).send();
  }

  async register(req: Request, res: Response) {
    const data = registerSchema.parse(req.body);
    const { user, accessToken, refreshToken } =
      await this.authService.register(data);
    return res
      .status(201)
      .json({ success: true, data: { user, accessToken, refreshToken } });
  }

  async login(req: Request, res: Response) {
    const data = loginSchema.parse(req.body);
    const { user, accessToken, refreshToken } =
      await this.authService.login(data);
    return res
      .status(200)
      .json({ success: true, data: { user, accessToken, refreshToken } });
  }

  async refresh(req: Request, res: Response) {
    const { refreshToken } = refreshTokenSchema.parse(req.body);
    const result = await this.authService.refresh(refreshToken);
    return res.status(200).json({ success: true, data: result });
  }
}

export default new AuthController(authService);
