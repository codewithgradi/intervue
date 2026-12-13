"use client";

import { useState } from "react";
import type { ProfileRecord } from "@/types/interview";

interface ProfileViewProps {
  initialProfile: ProfileRecord;
  onSave?: (updated: ProfileRecord) => Promise<void> | void;
}

export function ProfileView({ initialProfile, onSave }: ProfileViewProps) {
  const [profile, setProfile] = useState<ProfileRecord>(initialProfile);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave?.(profile);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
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
            value={profile.headline ?? ""}
            onChange={(e) =>
              setProfile({ ...profile, headline: e.target.value })
            }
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
              value={profile.target_role ?? ""}
              onChange={(e) =>
                setProfile({ ...profile, target_role: e.target.value })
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
              max={50}
              value={profile.experience_years ?? 0}
              onChange={(e) =>
                setProfile({
                  ...profile,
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
              value={profile.skills ?? ""}
              onChange={(e) =>
                setProfile({ ...profile, skills: e.target.value })
              }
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
              value={profile.location ?? ""}
              onChange={(e) =>
                setProfile({ ...profile, location: e.target.value })
              }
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
            value={profile.avatar_url ?? ""}
            onChange={(e) =>
              setProfile({ ...profile, avatar_url: e.target.value })
            }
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
            value={profile.bio ?? ""}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 p-3.5 text-sm text-slate-900 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs font-medium text-emerald-700">
            {savedNotice ? "Profile saved" : ""}
          </span>
          <button
            type="submit"
            className="cursor-pointer rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-700"
          >
            Save profile
          </button>
        </div>
      </form>
    </div>
  );
}
