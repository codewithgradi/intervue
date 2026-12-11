import bcrypt from "bcrypt";
import { db } from "../../prisma/db";
import { BadRequest, Unauthorized } from "../../shared/errors/custom-errors";
import {
  REFRESH_TOKEN_TTL_DAYS,
  generateAccessToken,
  generateRefreshToken,
  hashToken,
} from "../../shared/utils/jwt";
import type { LoginInput, RegisterInput } from "./auth.schema.";

const SALT_ROUNDS = 10;

interface SafeUser {
  id: number;
  name: string | null;
  email: string;
  role: string | null;
  lastLogedOutAt: Date | null;
}

class AuthService {
  private prisma = db.orm.public;

  private sanitizeUser(user: SafeUser): SafeUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      lastLogedOutAt: user.lastLogedOutAt,
    };
  }

  private getRefreshExpiry(): Date {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_TTL_DAYS);
    return expiresAt;
  }

  private async issueTokenPair(userId: number) {
    const accessToken = generateAccessToken(userId);
    const refreshToken = generateRefreshToken();
    const tokenHash = hashToken(refreshToken);

    await this.prisma.RefreshToken.create({
      userId,
      tokenHash,
      expiresAt: this.getRefreshExpiry(),
    });

    return { accessToken, refreshToken };
  }

  private async revokeAllUserRefreshTokens(userId: number) {
    await this.prisma.RefreshToken.where({
      userId,
      revokedAt: null,
    }).update({
      revokedAt: new Date(),
    });
  }

  async findUserByEmail(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    return this.prisma.User.whereUnique({ email: normalizedEmail }).first();
  }

  async register(data: RegisterInput) {
    const email = data.email.trim().toLowerCase();
    const { password, name } = data;

    const existing = await this.findUserByEmail(email);
    if (existing) {
      throw new BadRequest("user with this email already exists");
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await this.prisma.User.create({
      email,
      password: hashedPassword,
      name: name ?? null,
    });

    const tokens = await this.issueTokenPair(user.id);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async login(data: LoginInput) {
    const { email, password } = data;

    const user = await this.findUserByEmail(email);
    if (!user) {
      throw new Unauthorized("invalid email or password");
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      throw new Unauthorized("invalid email or password");
    }

    const tokens = await this.issueTokenPair(user.id);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async refresh(rawRefreshToken: string) {
    const tokenHash = hashToken(rawRefreshToken);
    const stored = await this.prisma.RefreshToken.whereUnique({
      tokenHash,
    }).first();

    if (!stored) {
      throw new Unauthorized("invalid refresh token");
    }

    // Reuse detection: token was already rotated/revoked
    if (stored.revokedAt) {
      await this.revokeAllUserRefreshTokens(stored.userId);
      throw new Unauthorized("refresh token reuse detected");
    }

    if (stored.expiresAt.getTime() <= Date.now()) {
      await this.prisma.RefreshToken.where({ id: stored.id }).update({
        revokedAt: new Date(),
      });
      throw new Unauthorized("refresh token expired");
    }

    const user = await this.prisma.User.where({ id: stored.userId }).first();
    if (!user) {
      throw new Unauthorized("user no longer exists");
    }

    const nextAccessToken = generateAccessToken(user.id);
    const nextRefreshToken = generateRefreshToken();
    const nextTokenHash = hashToken(nextRefreshToken);

    const replacement = await this.prisma.RefreshToken.create({
      userId: user.id,
      tokenHash: nextTokenHash,
      expiresAt: this.getRefreshExpiry(),
    });

    await this.prisma.RefreshToken.where({ id: stored.id }).update({
      revokedAt: new Date(),
      replacedById: replacement.id,
    });

    return {
      user: this.sanitizeUser(user),
      accessToken: nextAccessToken,
      refreshToken: nextRefreshToken,
    };
  }

  async getUser(id: number) {
    const user = await this.prisma.User.where({ id }).first();
    return user ? this.sanitizeUser(user) : null;
  }

  async deleteUser(id: number) {
    await this.revokeAllUserRefreshTokens(id);
    return this.prisma.User.where({ id }).delete();
  }

  async logout(userId: number, rawRefreshToken?: string) {
    if (rawRefreshToken) {
      const tokenHash = hashToken(rawRefreshToken);
      await this.prisma.RefreshToken.where({ tokenHash, userId }).update({
        revokedAt: new Date(),
      });
    } else {
      await this.revokeAllUserRefreshTokens(userId);
    }

    return this.prisma.User.where({ id: userId }).update({
      lastLogedOutAt: new Date(),
    });
  }
}

export default new AuthService();
