import type { Request, Response, NextFunction } from "express";
import emailVerificationService from "./email.verification.service";
import { verifyEmailSchema } from "./email.verification.schema";
import { AppError } from "../interview/interview.service";
import type { AuthRequest } from "../auth/auth.types";

export class EmailVerificationController {
  async send(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id ?? (req as { userId?: number }).userId;
      if (!userId) {
        throw new AppError(401, "Unauthorized");
      }

      await emailVerificationService.sendVerificationEmail(Number(userId));

      return res.status(200).json({
        message: "Verification email sent",
      });
    } catch (err) {
      return next(err);
    }
  }

  async verify(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = verifyEmailSchema.safeParse({
        email: req.query.email,
        token: req.query.token,
      });

      if (!parsed.success) {
        return res.status(400).json({
          message: "Invalid verification parameters",
          errors: parsed.error.flatten().fieldErrors,
        });
      }

      await emailVerificationService.confirmEmailVerification(parsed.data);

      return res.status(200).json({
        verified: true,
        message: "Email verified successfully",
      });
    } catch (err) {
      return next(err);
    }
  }
}

export default new EmailVerificationController();
