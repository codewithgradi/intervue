import crypto from "crypto";
import { db } from "../../prisma/db";
import { AppError } from "../interview/interview.service";
import { BadRequest } from "../../shared/errors/custom-errors";
import type { VerifyEmailInput } from "./email.verification.schema";

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24;
const COOLDOWN_MS = 60_000;
const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

function hashToken(rawToken: string) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function createTokenPair() {
  const rawToken = crypto.randomBytes(32).toString("hex");
  return {
    rawToken,
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
  };
}

async function sendBrevoEmail(params: {
  fromEmail: string;
  fromName: string;
  toEmail: string;
  toName?: string;
  subject: string;
  htmlContent: string;
}) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    throw new AppError(500, "BREVO_API_KEY is not configured");
  }

  const response = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: {
        name: params.fromName,
        email: params.fromEmail,
      },
      to: [
        {
          email: params.toEmail,
          ...(params.toName ? { name: params.toName } : {}),
        },
      ],
      subject: params.subject,
      htmlContent: params.htmlContent,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => "");
    console.error("Brevo API error:", response.status, details);
    throw new AppError(502, "Failed to send verification email");
  }
}

export class EmailVerificationService {
  async sendVerificationEmail(userId: number) {
    const user = await db.orm.public.User.where({ id: userId }).first();
    if (!user || user.emailVerified) return;

    if (
      user.verifyLastSentAt &&
      Date.now() - new Date(user.verifyLastSentAt).getTime() < COOLDOWN_MS
    ) {
      throw new AppError(
        429,
        "Please wait before requesting another verification email",
      );
    }

    const { rawToken, tokenHash, expiresAt } = createTokenPair();

    await db.orm.public.User.where({ id: user.id }).update({
      verifyTokenHash: tokenHash,
      verifyTokenExpiresAt: expiresAt,
      verifyLastSentAt: new Date(),
    });

    const frontendUrl = process.env.FRONTEND_URL ?? process.env.APP_URL;
    const fromEmail = process.env.EMAIL_FROM;
    const fromName = process.env.EMAIL_FROM_NAME ?? "Intervue";

    if (!frontendUrl || !fromEmail) {
      throw new AppError(500, "Email configuration is incomplete");
    }

    const verifyUrl = `${frontendUrl}/verify-email?token=${rawToken}&email=${encodeURIComponent(user.email)}`;

    await sendBrevoEmail({
      fromEmail,
      fromName,
      toEmail: user.email,
      toName: user.name ?? undefined,
      subject: "Verify your email address",
      htmlContent: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #ffffff; color: #111111; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="margin: 0 0 12px; font-size: 20px; font-weight: 600;">Verify your email</h2>
          <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.5; color: #4b5563;">
            Click the button below to confirm your email address. This link expires in 24 hours.
          </p>
          <a href="${verifyUrl}" style="display: inline-block; padding: 10px 20px; background: #16a34a; color: #ffffff; font-size: 14px; font-weight: 500; text-decoration: none; border-radius: 6px;">
            Verify Email
          </a>
        </div>
      `,
    });
  }

  async confirmEmailVerification({ email, token }: VerifyEmailInput) {
    const user = await db.orm.public.User.where({ email }).first();

    if (!user || !user.verifyTokenHash || !user.verifyTokenExpiresAt) {
      throw new BadRequest("Invalid or already used verification link");
    }

    if (new Date(user.verifyTokenExpiresAt) < new Date()) {
      throw new BadRequest("Verification link has expired");
    }

    const incomingHash = hashToken(token);
    const storedBuf = Buffer.from(user.verifyTokenHash, "utf8");
    const incomingBuf = Buffer.from(incomingHash, "utf8");

    if (
      storedBuf.length !== incomingBuf.length ||
      !crypto.timingSafeEqual(storedBuf, incomingBuf)
    ) {
      throw new BadRequest("Invalid verification token");
    }

    await db.orm.public.User.where({ id: user.id }).update({
      emailVerified: true,
      verifyTokenHash: null,
      verifyTokenExpiresAt: null,
    });
  }
}

export default new EmailVerificationService();
