import bcrypt from "bcrypt";
import { db } from "../../prisma/db";
import { BadRequest, Unauthorized } from "../../shared/errors/custom-errors";
import { generateToken } from "../../shared/utils/jwt";
import type { LoginInput, RegisterInput } from "./auth.schema.";

const SALT_ROUNDS = 10;

interface SafeUser {
  id: number;
  name: string ;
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
      lastLogedOutAt:user.lastLogedOutAt,
    };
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

    const token = generateToken(user.id);

    return {
      user: this.sanitizeUser(user),
      token,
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

    const token = generateToken(user.id);

    return {
      user: this.sanitizeUser(user),
      token,
    };
  }

  async getUser(id: number) {
    const user = await this.prisma.User.where({ id }).first();
    return user ? this.sanitizeUser(user) : null;
  }

  async deleteUser(id: number) {
    return this.prisma.User.where({ id }).delete();
  }

  async logout(id: number) {
    return this.prisma.User.where({ id }).update({
      lastLogedOutAt: new Date(),
    });
  }
}

export default new AuthService();
