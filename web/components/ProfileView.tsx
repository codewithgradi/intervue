"use client";

import { useState, useEffect } from "react";
import { useProfileService } from "@/api/hooks/useProfileService"; 
import type {
  GetProfileResponse,
  ProfileRecord,
  UpdateProfileInput,
} from "@/api/services/profileService"; 
import { ErrorToast } from "./ErrorToast"; 

export interface EditableProfileForm {
  name: string;
  headline: string;
  target_role: string;
  experience_years: number;
  skills: string;
  location: string;
  avatar_url: string;
  bio: string;
}

interface ProfileViewProps {
  initialProfile?: Partial<ProfileRecord> & {
    target_role?: string | null;
    experience_years?: number | null;
    avatar_url?: string | null;
    name?: string | null;
  };
  usePutMethod?: boolean;
  onSave?: (updated: GetProfileResponse) => Promise<void> | void;
}

function toFormState(
  src?: ProfileViewProps["initialProfile"],
): EditableProfileForm {
  return {
    name: src?.name ?? "",
    headline: src?.headline ?? "",
    target_role: src?.targetRole ?? src?.target_role ?? "",
    experience_years: src?.experienceYears ?? src?.experience_years ?? 0,
    skills: src?.skills ?? "",
    location: src?.location ?? "",
    avatar_url: src?.avatarUrl ?? src?.avatar_url ?? "",
    bio: src?.bio ?? "",
  };
}

function toUpdateInput(form: EditableProfileForm): UpdateProfileInput {
  const cleanString = (val: string) => {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  };

  return {
    ...(form.name.trim() ? { name: form.name.trim() } : {}),
    headline: cleanString(form.headline),
    targetRole: cleanString(form.target_role),
    experienceYears: Number.isFinite(form.experience_years)
      ? Math.max(0, Math.min(60, Math.trunc(form.experience_years)))
      : 0,
    skills: cleanString(form.skills),
    location: cleanString(form.location),
    avatarUrl: cleanString(form.avatar_url),
    bio: cleanString(form.bio),
  };
}

export function ProfileView({
  initialProfile,
  usePutMethod = false,
  onSave,
}: ProfileViewProps) {
  const {
    patch,
    put,
    profile: hookProfile,
    loading,
    error,
  } = useProfileService();

  const [form, setForm] = useState<EditableProfileForm>(() =>
    toFormState(initialProfile),
  );
  const [dismissedError, setDismissedError] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (hookProfile) {
      setForm((prev) => ({
        ...prev,
        headline: hookProfile.headline ?? "",
        target_role: hookProfile.targetRole ?? "",
        experience_years: hookProfile.experienceYears ?? 0,
        skills: hookProfile.skills ?? "",
        location: hookProfile.location ?? "",
        avatar_url: hookProfile.avatarUrl ?? "",
        bio: hookProfile.bio ?? "",
      }));
    }
  }, [hookProfile]);

  useEffect(() => {
    if (error) {
      setDismissedError(false);
    }
  }, [error]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setDismissedError(false);
    setSavedNotice(false);

    const payload = toUpdateInput(form);
    const res = usePutMethod ? await put(payload) : await patch(payload);

    if (res) {
      await onSave?.(res);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    }
  };

  const visibleError = dismissedError ? null : error;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <ErrorToast
        error={visibleError}
        onDismiss={() => setDismissedError(true)}
      />

      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Keep your role target, skills, and bio up to date for tailored
          interview prompts.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <div>
          <label
            htmlFor="profile-headline"
            className="block text-xs font-semibold text-slate-700"
          >
            Headline
          </label>
          <input
            id="profile-headline"
            type="text"
            value={form.headline}
            onChange={(e) => setForm({ ...form, headline: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="profile-role"
              className="block text-xs font-semibold text-slate-700"
            >
              Target role
            </label>
            <input
              id="profile-role"
              type="text"
              value={form.target_role}
              onChange={(e) =>
                setForm({ ...form, target_role: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-exp"
              className="block text-xs font-semibold text-slate-700"
            >
              Years of experience
            </label>
            <input
              id="profile-exp"
              type="number"
              min={0}
              max={60}
              value={form.experience_years}
              onChange={(e) =>
                setForm({
                  ...form,
                  experience_years: Number(e.target.value),
                })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="profile-skills"
              className="block text-xs font-semibold text-slate-700"
            >
              Skills
            </label>
            <input
              id="profile-skills"
              type="text"
              value={form.skills}
              onChange={(e) => setForm({ ...form, skills: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-location"
              className="block text-xs font-semibold text-slate-700"
            >
              Location
            </label>
            <input
              id="profile-location"
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="profile-avatar"
            className="block text-xs font-semibold text-slate-700"
          >
            Avatar URL
          </label>
          <input
            id="profile-avatar"
            type="url"
            value={form.avatar_url}
            onChange={(e) => setForm({ ...form, avatar_url: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="profile-bio"
            className="block text-xs font-semibold text-slate-700"
          >
            Bio
          </label>
          <textarea
            id="profile-bio"
            rows={4}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 p-3.5 text-sm text-slate-900 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs font-medium text-emerald-700">
            {savedNotice ? "Profile saved" : ""}
          </span>
          <button
            type="submit"
            disabled={loading}
            className="cursor-pointer rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Saving..." : "Save profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
