"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useProfileService } from "@/api/hooks/useProfileService";
import { useInterviewService } from "@/api/hooks/useInterviewSession";
import { useAuthService } from "@/api/hooks/useAuthService";
import type {
  GetProfileResponse,
  ProfileRecord,
  UpdateProfileInput,
} from "@/api/services/profileService";
import { AllInterviewsView } from "@/components/AllInterviewsViews";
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
  onUnauthorized?: () => void;
  onSignedOut?: () => void;
  onViewAllInterviews?: () => void;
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

function getInitials(name: string, headline: string): string {
  const source = name.trim() || headline.trim();
  if (!source) return "?";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatMemberDate(iso?: string): string {
  if (!iso) return "Active member";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Active member";
  return date.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

function formatInterviewDate(iso?: string | null): string {
  if (!iso) return "Recent";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recent";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatScoreBadge(item: {
  overallScore?: number | null;
  score?: number | null;
}): string | null {
  const value =
    typeof item.overallScore === "number"
      ? item.overallScore
      : typeof item.score === "number"
        ? item.score
        : null;
  if (value === null) return null;
  return value > 10 ? `${value}%` : `${value}/10`;
}

function ProfileSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading dashboard"
      className="w-full space-y-6"
    >
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_12px_40px_rgba(15,23,42,0.05)]">
        <div className="h-36 w-full animate-pulse bg-violet-50" />
        <div className="px-8 pb-8">
          <div className="-mt-16 flex items-end justify-between gap-4">
            <div className="h-32 w-32 animate-pulse rounded-full border-4 border-white bg-violet-100" />
            <div className="flex gap-2.5">
              <div className="h-10 w-24 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-10 w-32 animate-pulse rounded-xl bg-violet-100" />
            </div>
          </div>
          <div className="mt-5 space-y-3">
            <div className="h-7 w-60 animate-pulse rounded-lg bg-slate-200/80" />
            <div className="h-4 w-80 max-w-full animate-pulse rounded bg-slate-100" />
            <div className="flex gap-4 pt-1">
              <div className="h-4 w-36 animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-44 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-7">
            <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-7">
            <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
            <div className="h-14 w-full animate-pulse rounded-2xl bg-slate-100" />
            <div className="h-14 w-full animate-pulse rounded-2xl bg-slate-100" />
          </div>
        </div>
        <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-7">
          <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-slate-100" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-slate-100" />
        </div>
      </div>
    </div>
  );
}

export function ProfileView({
  initialProfile,
  usePutMethod = false,
  onSave,
  onUnauthorized,
  onSignedOut,
  onViewAllInterviews,
}: ProfileViewProps) {
  const {
    me,
    patch,
    put,
    user,
    profile: hookProfile,
    loading,
    error,
    unauthorized,
  } = useProfileService();

  const {
    getAll: getAllInterviews,
    interviews: recentInterviews,
    pagination: interviewPagination,
    loading: loadingInterviews,
    error: interviewError,
    unauthorized: interviewsUnauthorized,
  } = useInterviewService();

  const { logout, loading: signingOut, error: authError } = useAuthService();

  const [form, setForm] = useState<EditableProfileForm>(() =>
    toFormState(initialProfile),
  );
  const [hasLoadedOnce, setHasLoadedOnce] = useState(Boolean(initialProfile));
  const [isEditing, setIsEditing] = useState(false);
  const [viewingAllInterviews, setViewingAllInterviews] = useState(false);
  const [selectedInterviewId, setSelectedInterviewId] = useState<number | null>(
    null,
  );
  const [signOutModalOpen, setSignOutModalOpen] = useState(false);
  const [dismissedError, setDismissedError] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      await Promise.all([me(), getAllInterviews({ page: 1, limit: 5 })]);
      if (active) {
        setHasLoadedOnce(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [me, getAllInterviews]);

  useEffect(() => {
    if (hookProfile || user) {
      setForm((prev) => ({
        ...prev,
        name: hookProfile?.name ?? user?.name ?? prev.name,
        headline: hookProfile?.headline ?? "",
        target_role: hookProfile?.targetRole ?? "",
        experience_years: hookProfile?.experienceYears ?? 0,
        skills: hookProfile?.skills ?? "",
        location: hookProfile?.location ?? "",
        avatar_url: hookProfile?.avatarUrl ?? "",
        bio: hookProfile?.bio ?? "",
      }));
    }
  }, [hookProfile, user]);

  useEffect(() => {
    if (error || authError || interviewError) {
      setDismissedError(false);
    }
  }, [error, authError, interviewError]);

  useEffect(() => {
    if (!signOutModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !signingOut) {
        setSignOutModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [signOutModalOpen, signingOut]);

  const handleUnauthorizedAction = useCallback(() => {
    if (onUnauthorized) {
      onUnauthorized();
      return;
    }
    if (typeof window !== "undefined") {
      window.location.assign("/login");
    }
  }, [onUnauthorized]);

  const handleConfirmSignOut = useCallback(async () => {
    if (signingOut) return;
    setDismissedError(false);
    await logout();
    setSignOutModalOpen(false);
    if (onSignedOut) {
      onSignedOut();
      return;
    }
    if (typeof window !== "undefined") {
      window.location.assign("/login");
    }
  }, [logout, onSignedOut, signingOut]);

  const handleOpenAllInterviews = useCallback(
    (preselectId?: number) => {
      if (onViewAllInterviews && !preselectId) {
        onViewAllInterviews();
        return;
      }
      setSelectedInterviewId(preselectId ?? null);
      setViewingAllInterviews(true);
    },
    [onViewAllInterviews],
  );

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
      setIsEditing(false);
      setTimeout(() => setSavedNotice(false), 3000);
    }
  };

  const averageScoreLabel = useMemo(() => {
    const scored = recentInterviews
      .map((item) =>
        typeof item.overallScore === "number"
          ? item.overallScore
          : typeof item.score === "number"
            ? item.score
            : null,
      )
      .filter((val): val is number => val !== null);

    if (scored.length === 0) return null;
    const avg = scored.reduce((acc, v) => acc + v, 0) / scored.length;
    const rounded = Number.isInteger(avg) ? String(avg) : avg.toFixed(1);
    return avg > 10 ? `${rounded}%` : `${rounded}/10`;
  }, [recentInterviews]);

  const isOnboardingIncomplete =
    hasLoadedOnce &&
    !form.target_role.trim() &&
    !form.headline.trim() &&
    !form.skills.trim();

  const isSessionExpired = unauthorized || interviewsUnauthorized;
  const activeError = authError ?? error ?? interviewError;
  const visibleError = dismissedError ? null : activeError;
  const skillList = form.skills
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const showSkeleton = loading && (!hasLoadedOnce || (!hookProfile && !user));

  if (isSessionExpired) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#FAFAFC] px-4 py-10 text-slate-900">
        <div
          role="alert"
          className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-8 text-center shadow-[0_20px_50px_rgba(15,23,42,0.06)]"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-100 bg-violet-50 text-violet-600">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.9}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>

          <h1 className="mt-5 text-xl font-bold tracking-tight text-slate-900">
            Your session has expired
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {activeError?.message ||
              "Please sign in again to view and manage your profile."}
          </p>

          <button
            type="button"
            onClick={handleUnauthorizedAction}
            className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(124,58,237,0.3)] transition hover:bg-violet-700"
          >
            Sign in to continue
          </button>
        </div>
      </div>
    );
  }

  if (viewingAllInterviews) {
    return (
      <AllInterviewsView
        initialSelectedId={selectedInterviewId}
        onBack={() => {
          setViewingAllInterviews(false);
          setSelectedInterviewId(null);
        }}
        onUnauthorized={handleUnauthorizedAction}
      />
    );
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#FAFAFC] px-4 py-10 text-slate-900">
      <div className="flex min-h-[70vh] w-[94vw] max-w-5xl flex-col justify-center space-y-6 lg:w-[70vw]">
        {/* <ErrorToast
          error={visibleError}
          onDismiss={() => setDismissedError(true)}
        /> */}

        {showSkeleton ? (
          <ProfileSkeleton />
        ) :
           isOnboardingIncomplete ? (
              <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-violet-200 bg-white px-6 py-4 shadow-sm">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Complete your onboarding
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    You skipped onboarding earlier. Finish setting up your role
                    and skills.
                  </p>
                </div>
                <a
                  href="/onboarding"
                  className="inline-flex items-center justify-center rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-700"
                >
                  Go to onboarding
                </a>
              </section>
            ):
        (
          <>
            <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_12px_40px_rgba(15,23,42,0.04)]">
              <div className="relative h-36 w-full overflow-hidden border-b border-violet-100/80 bg-gradient-to-br from-violet-50 via-purple-50/70 to-white">
                <div
                  className="absolute inset-0 opacity-45"
                  style={{
                    backgroundImage:
                      "radial-gradient(#7c3aed 0.75px, transparent 0.75px)",
                    backgroundSize: "18px 18px",
                  }}
                />
                <div className="absolute -top-12 -right-12 h-48 w-48 rounded-full bg-violet-200/40 blur-2xl" />
                <div className="absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-purple-200/30 blur-2xl" />
              </div>

              <div className="px-6 pb-8 sm:px-8">
                <div className="-mt-16 flex flex-wrap items-end justify-between gap-4">
                  <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-full border-4 border-white bg-white shadow-[0_8px_24px_rgba(124,58,237,0.14)] ring-1 ring-violet-100">
                    {form.avatar_url ? (
                      <img
                        src={form.avatar_url}
                        alt={form.name || "Profile avatar"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-600 to-purple-700 text-3xl font-bold tracking-tight text-white">
                        {getInitials(form.name, form.headline)}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    {savedNotice && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3.5 py-1.5 text-xs font-semibold text-violet-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-violet-600" />
                        Changes saved
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={signingOut}
                      onClick={() => setSignOutModalOpen(true)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50/60 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <svg
                        className="h-3.5 w-3.5 text-slate-500"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                        />
                      </svg>
                      Sign out
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setSavedNotice(false);
                        setIsEditing((prev) => !prev);
                      }}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                        isEditing
                          ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          : "bg-violet-600 text-white shadow-[0_4px_14px_rgba(124,58,237,0.3)] hover:bg-violet-700"
                      }`}
                    >
                      {!isEditing && (
                        <svg
                          className="h-3.5 w-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                          />
                        </svg>
                      )}
                      {isEditing ? "Close editor" : "Edit profile"}
                    </button>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">
                      {form.name || "Unnamed Member"}
                    </h1>

                    {user?.subscription && (
                      <span className="inline-flex items-center rounded-md border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-violet-700 uppercase">
                        {user.subscription}
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-base font-medium text-slate-700">
                    {form.headline || (
                      <span className="text-slate-400">
                        Add a professional headline
                      </span>
                    )}
                  </p>

                  <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <svg
                        className="h-4 w-4 text-violet-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.8}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      {form.location || "Location not specified"}
                    </span>

                    {user?.email && (
                      <span className="inline-flex items-center gap-1.5">
                        <svg
                          className="h-4 w-4 text-violet-600"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={1.8}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                          />
                        </svg>
                        {user.email}
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1.5">
                      <svg
                        className="h-4 w-4 text-violet-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.8}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                        />
                      </svg>
                      {form.experience_years}{" "}
                      {form.experience_years === 1 ? "year" : "years"}{" "}
                      experience
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {isEditing && (
              <form
                onSubmit={handleSubmit}
                className="space-y-5 rounded-3xl border border-violet-200/80 bg-white p-6 shadow-[0_16px_45px_rgba(124,58,237,0.08)] sm:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-slate-900">
                      Edit profile details
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Changes update your public profile and interview
                      personalization.
                    </p>
                  </div>
                  <span className="rounded-full bg-violet-50 px-3 py-1 text-[11px] font-semibold text-violet-700">
                    Editing mode
                  </span>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="profile-name"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Full name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-violet-600 focus:bg-white focus:ring-3 focus:ring-violet-600/10 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-headline"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Professional headline
                    </label>
                    <input
                      id="profile-headline"
                      type="text"
                      value={form.headline}
                      onChange={(e) =>
                        setForm({ ...form, headline: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-violet-600 focus:bg-white focus:ring-3 focus:ring-violet-600/10 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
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
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-violet-600 focus:bg-white focus:ring-3 focus:ring-violet-600/10 focus:outline-none"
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
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-violet-600 focus:bg-white focus:ring-3 focus:ring-violet-600/10 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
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
                      onChange={(e) =>
                        setForm({ ...form, location: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-violet-600 focus:bg-white focus:ring-3 focus:ring-violet-600/10 focus:outline-none"
                    />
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
                      onChange={(e) =>
                        setForm({ ...form, avatar_url: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-violet-600 focus:bg-white focus:ring-3 focus:ring-violet-600/10 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-skills"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Skills (comma-separated)
                  </label>
                  <input
                    id="profile-skills"
                    type="text"
                    value={form.skills}
                    onChange={(e) =>
                      setForm({ ...form, skills: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-violet-600 focus:bg-white focus:ring-3 focus:ring-violet-600/10 focus:outline-none"
                  />
                  {skillList.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {skillList.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="profile-bio"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      About / Summary
                    </label>
                    <span className="text-[11px] text-slate-400">
                      {form.bio.length} chars
                    </span>
                  </div>
                  <textarea
                    id="profile-bio"
                    rows={4}
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/40 p-3.5 text-sm text-slate-900 transition focus:border-violet-600 focus:bg-white focus:ring-3 focus:ring-violet-600/10 focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="cursor-pointer rounded-xl bg-violet-600 px-6 py-2.5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(124,58,237,0.3)] transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? "Saving changes..." : "Save changes"}
                  </button>
                </div>
              </form>
            )}

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="space-y-6 lg:col-span-2">
                <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.03)] sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold tracking-tight text-slate-900">
                        Recent Interviews
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Your latest 5 mock interview sessions
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenAllInterviews()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50/70 px-3.5 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-100/80"
                    >
                      View all interviews
                      {typeof interviewPagination?.total === "number" && (
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-violet-700">
                          {interviewPagination.total}
                        </span>
                      )}
                      <span aria-hidden="true">→</span>
                    </button>
                  </div>

                  <div className="mt-4">
                    {loadingInterviews ? (
                      <div className="space-y-2.5">
                        {[1, 2, 3].map((row) => (
                          <div
                            key={row}
                            className="h-14 w-full animate-pulse rounded-2xl bg-slate-100"
                          />
                        ))}
                      </div>
                    ) : recentInterviews.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 bg-[#FAFAFC] px-5 py-7 text-center">
                        <p className="text-sm font-semibold text-slate-700">
                          No interviews yet
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Start your first mock interview to track your progress
                          here.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {recentInterviews.slice(0, 5).map((item) => {
                          const label =
                            item.targetRole ||
                            item.role ||
                            `Interview Session #${item.id}`;
                          const badgeScore = formatScoreBadge(item);

                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleOpenAllInterviews(item.id)}
                              className="group flex w-full cursor-pointer items-center justify-between gap-4 py-3.5 text-left transition first:pt-1 last:pb-1 hover:bg-violet-50/30"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="truncate text-sm font-semibold text-slate-900 group-hover:text-violet-700">
                                    {label}
                                  </span>
                                  <span className="rounded-md border border-violet-100 bg-violet-50/80 px-2 py-0.5 text-[10px] font-semibold text-violet-700 capitalize">
                                    {item.status || "completed"}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-xs text-slate-500">
                                  Session #{item.id} •{" "}
                                  {formatInterviewDate(item.createdAt)}
                                  {typeof item.questionCount === "number"
                                    ? ` • ${item.questionCount}${
                                        typeof item.maxQuestions === "number"
                                          ? `/${item.maxQuestions}`
                                          : ""
                                      } Qs`
                                    : ""}
                                </p>
                              </div>

                              <div className="flex shrink-0 items-center gap-3">
                                {badgeScore && (
                                  <span className="rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-bold text-violet-700">
                                    {badgeScore}
                                  </span>
                                )}
                                <span className="text-xs font-semibold text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-violet-600">
                                  Details →
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>

                <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.03)] sm:p-7">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold tracking-tight text-slate-900">
                      About
                    </h2>
                    <span className="h-1.5 w-1.5 rounded-full bg-violet-600" />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-slate-600">
                    {form.bio || (
                      <span className="text-slate-400">
                        No summary added yet. Use &ldquo;Edit profile&rdquo; to
                        introduce your background and goals.
                      </span>
                    )}
                  </p>
                </section>

                <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.03)] sm:p-7">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold tracking-tight text-slate-900">
                      Skills &amp; Expertise
                    </h2>
                    <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
                      {skillList.length}
                    </span>
                  </div>

                  {skillList.length > 0 ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {skillList.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-violet-100 bg-violet-50/70 px-3.5 py-1.5 text-xs font-semibold text-violet-800 transition hover:border-violet-200 hover:bg-violet-100/70"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-violet-600" />
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-slate-400">
                      No skills listed yet.
                    </p>
                  )}
                </section>
              </div>

              <aside className="space-y-6">
                <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.03)] sm:p-7">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold tracking-tight text-slate-900">
                      Interview Snapshot
                    </h2>
                    <span className="h-2 w-2 rounded-full bg-violet-600" />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-violet-100/80 bg-violet-50/50 p-3.5">
                      <p className="text-[11px] font-medium text-slate-500">
                        Total Sessions
                      </p>
                      <p className="mt-1 text-xl font-extrabold text-violet-800">
                        {interviewPagination?.total ?? recentInterviews.length}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-[#FAFAFC] p-3.5">
                      <p className="text-[11px] font-medium text-slate-500">
                        Recent Avg
                      </p>
                      <p className="mt-1 text-xl font-extrabold text-slate-900">
                        {averageScoreLabel ?? "—"}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenAllInterviews()}
                    className="mt-4 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50/60 hover:text-violet-700"
                  >
                    Open full interview archive
                  </button>
                </section>

                <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.03)] sm:p-7">
                  <h2 className="text-base font-bold tracking-tight text-slate-900">
                    Career &amp; Account
                  </h2>

                  <dl className="mt-4 divide-y divide-slate-100 text-xs">
                    <div className="py-3 first:pt-0">
                      <dt className="font-medium text-slate-400">
                        Target Role
                      </dt>
                      <dd className="mt-1 font-semibold text-slate-900">
                        {form.target_role || "Not specified"}
                      </dd>
                    </div>

                    <div className="py-3">
                      <dt className="font-medium text-slate-400">Experience</dt>
                      <dd className="mt-1 font-semibold text-slate-900">
                        {form.experience_years}{" "}
                        {form.experience_years === 1 ? "year" : "years"}
                      </dd>
                    </div>

                    <div className="py-3">
                      <dt className="font-medium text-slate-400">
                        Account Role
                      </dt>
                      <dd className="mt-1 font-semibold text-slate-900 capitalize">
                        {user?.role || "Member"}
                      </dd>
                    </div>

                    <div className="py-3 last:pb-0">
                      <dt className="font-medium text-slate-400">
                        Member Since
                      </dt>
                      <dd className="mt-1 font-semibold text-slate-900">
                        {formatMemberDate(
                          user?.createdAt ?? hookProfile?.createdAt,
                        )}
                      </dd>
                    </div>
                  </dl>
                </section>
              </aside>
            </div>
          </>
        )}
      </div>

      {signOutModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sign-out-modal-title"
          aria-describedby="sign-out-modal-description"
          onClick={() => {
            if (!signingOut) setSignOutModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 px-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[0_24px_60px_rgba(15,23,42,0.16)] sm:p-7"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-violet-100 bg-violet-50 text-violet-600">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
              </div>

              <div className="flex-1">
                <h2
                  id="sign-out-modal-title"
                  className="text-lg font-bold tracking-tight text-slate-900"
                >
                  Sign out of your account?
                </h2>
                <p
                  id="sign-out-modal-description"
                  className="mt-1.5 text-sm leading-relaxed text-slate-500"
                >
                  Do you wish to continue signing out? Your current session will
                  end and you will need to sign in again to access your profile.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={signingOut}
                onClick={() => setSignOutModalOpen(false)}
                className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={signingOut}
                onClick={handleConfirmSignOut}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(124,58,237,0.3)] transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {signingOut ? "Signing out..." : "Continue & sign out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
