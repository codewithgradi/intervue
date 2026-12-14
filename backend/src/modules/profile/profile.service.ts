import { db } from "../../prisma/db";
import { AppError } from "../interview/interview.service";
import type {
  CreateProfileInput,
  UpdateProfileInput,
} from "./profile.schema.js";

export class ProfileService {
  async getProfile(userId: number) {
    const user = await db.orm.public.User.where({ id: userId }).first();

    if (!user) {
      throw new AppError(404, "User not found");
    }

    const profile = await db.orm.public.Profile.where({ userId }).first();

    if (!profile) {
      throw new AppError(404, "Profile not found for user");
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        subscription: user.subscription,
        createdAt: user.createdAt,
      },
      profile,
    };
  }

  async createProfile(userId: number, input: CreateProfileInput) {
    const user = await db.orm.public.User.where({ id: userId }).first();

    if (!user) {
      throw new AppError(404, "User not found");
    }

    const existing = await db.orm.public.Profile.where({ userId }).first();

    if (existing) {
      throw new AppError(409, "Profile already exists for this user");
    }

    if (input.name && input.name !== user.name) {
      await db.orm.public.User.where({ id: userId }).update({
        name: input.name,
      });
    }

    const created = await db.orm.public.Profile.create({
      userId,
      headline: input.headline ?? null,
      bio: input.bio ?? null,
      targetRole: input.targetRole ?? null,
      experienceYears: input.experienceYears ?? null,
      skills: input.skills ?? null,
      location: input.location ?? null,
      avatarUrl: input.avatarUrl ?? null,
      updatedAt: new Date(),
    });

    return {
      userId,
      profile: created,
    };
  }

  async updateProfile(userId: number, input: UpdateProfileInput) {
    const user = await db.orm.public.User.where({ id: userId }).first();

    if (!user) {
      throw new AppError(404, "User not found");
    }

    const existing = await db.orm.public.Profile.where({ userId }).first();

    if (!existing) {
      throw new AppError(404, "Profile not found for user");
    }

    if (input.name !== undefined && input.name !== user.name) {
      await db.orm.public.User.where({ id: userId }).update({
        name: input.name,
      });
    }

    const updateData: {
      headline?: string | null;
      bio?: string | null;
      targetRole?: string | null;
      experienceYears?: number | null;
      skills?: string | null;
      location?: string | null;
      avatarUrl?: string | null;
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };

    if (input.headline !== undefined) updateData.headline = input.headline;
    if (input.bio !== undefined) updateData.bio = input.bio;
    if (input.targetRole !== undefined)
      updateData.targetRole = input.targetRole;
    if (input.experienceYears !== undefined) {
      updateData.experienceYears = input.experienceYears;
    }
    if (input.skills !== undefined) updateData.skills = input.skills;
    if (input.location !== undefined) updateData.location = input.location;
    if (input.avatarUrl !== undefined) updateData.avatarUrl = input.avatarUrl;

    await db.orm.public.Profile.where({ userId }).update(updateData);

    const updatedProfile = await db.orm.public.Profile.where({
      userId,
    }).first();

    return {
      userId,
      profile: updatedProfile,
    };
  }
}

export const profileService = new ProfileService();
