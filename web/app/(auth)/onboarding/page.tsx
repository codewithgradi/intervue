"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useProfileService } from "@/api/hooks/useProfileService";
import type { CreateProfileInput } from "@/api/services/profileService";
import { ErrorToast } from "@/components/ErrorToast";

export interface ProfileOnboardingData {
  headline: string;
  target_role: string;
  experience_years: number | null;
  skills: string;
  location: string;
  avatar_url: string;
  bio: string;
}

interface OnboardingStepConfig {
  key: keyof ProfileOnboardingData;
  chapter: string;
  prompt: string;
  storyHint: string;
  encouragement: string;
  placeholder: string;
  type: "text" | "number" | "textarea" | "avatar";
  quickPicks?: string[];
}

const STEPS: OnboardingStepConfig[] = [
  {
    key: "headline",
    chapter: "Chapter 1",
    prompt: "What is your headline?",
    storyHint: "Sum up what you build or focus on in one line.",
    encouragement: "Saved.",
    placeholder: "Headline",
    type: "text",
    quickPicks: [],
  },
  {
    key: "target_role",
    chapter: "Chapter 2",
    prompt: "Which role are you targeting?",
    storyHint: "Set the role you want to prepare for.",
    encouragement: "Saved.",
    placeholder: "Target role",
    type: "text",
    quickPicks: [],
  },
  {
    key: "experience_years",
    chapter: "Chapter 3",
    prompt: "How many years of experience do you have?",
    storyHint: "Adjust your years of experience.",
    encouragement: "Saved.",
    placeholder: "0",
    type: "number",
  },
  {
    key: "skills",
    chapter: "Chapter 4",
    prompt: "Which skills do you work with?",
    storyHint: "Add comma-separated skills.",
    encouragement: "Saved.",
    placeholder: "Skills (comma separated)",
    type: "text",
    quickPicks: [],
  },
  {
    key: "location",
    chapter: "Chapter 5",
    prompt: "Where are you located?",
    storyHint: "Enter your city or region.",
    encouragement: "Saved.",
    placeholder: "Location",
    type: "text",
  },
  {
    key: "avatar_url",
    chapter: "Chapter 6",
    prompt: "Add an avatar URL",
    storyHint: "Paste a direct image URL or leave blank.",
    encouragement: "Saved.",
    placeholder: "https://...",
    type: "avatar",
  },
  {
    key: "bio",
    chapter: "Chapter 7",
    prompt: "Write a short bio",
    storyHint: "Share a brief summary about your work.",
    encouragement: "Saved.",
    placeholder: "Bio",
    type: "textarea",
  },
];

const INITIAL_PROFILE: ProfileOnboardingData = {
  headline: "",
  target_role: "",
  experience_years: null,
  skills: "",
  location: "",
  avatar_url: "",
  bio: "",
};

const ALL_NULL_PROFILE_INPUT: CreateProfileInput = {
  headline: null,
  targetRole: null,
  experienceYears: null,
  skills: null,
  location: null,
  avatarUrl: null,
  bio: null,
};

function toCreateProfileInput(
  data: ProfileOnboardingData,
  skipped: Record<string, boolean>,
): CreateProfileInput {
  const cleanString = (val: string, key: keyof ProfileOnboardingData) => {
    if (skipped[key]) return null;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  };

  const experienceYears =
    skipped.experience_years || data.experience_years === null
      ? null
      : Number.isFinite(data.experience_years)
        ? Math.max(0, Math.min(60, Math.trunc(data.experience_years)))
        : null;

  return {
    headline: cleanString(data.headline, "headline"),
    targetRole: cleanString(data.target_role, "target_role"),
    experienceYears,
    skills: cleanString(data.skills, "skills"),
    location: cleanString(data.location, "location"),
    avatarUrl: cleanString(data.avatar_url, "avatar_url"),
    bio: cleanString(data.bio, "bio"),
  };
}

export default function OnboardingPage() {
  const router = useRouter();
  const { onBoard, error, loading } = useProfileService();

  const [dismissedError, setDismissedError] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [skippedSteps, setSkippedSteps] = useState<Record<string, boolean>>({});
  const [formData, setFormData] =
    useState<ProfileOnboardingData>(INITIAL_PROFILE);
  const [pulseMessage, setPulseMessage] = useState<string | null>(null);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);

  const pulseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (error) {
      setDismissedError(false);
    }
  }, [error]);

  useEffect(() => {
    return () => {
      if (pulseTimeoutRef.current) {
        clearTimeout(pulseTimeoutRef.current);
      }
    };
  }, []);

  const triggerPulse = (message: string, durationMs: number) => {
    if (pulseTimeoutRef.current) {
      clearTimeout(pulseTimeoutRef.current);
    }
    setPulseMessage(message);
    pulseTimeoutRef.current = setTimeout(() => {
      setPulseMessage(null);
    }, durationMs);
  };

  const currentStep = STEPS[stepIndex];
  const progressPercent = Math.round(((stepIndex + 1) / STEPS.length) * 100);

  const submitAndRedirect = async (payload: CreateProfileInput) => {
    setDismissedError(false);
    const res = await onBoard(payload);
    if (res?.data?.profile) {
      router.push("/dashboard");
    }
  };

  const advanceOrFinish = async (
    nextData: ProfileOnboardingData,
    nextSkipped: Record<string, boolean>,
  ) => {
    if (stepIndex < STEPS.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      const payload = toCreateProfileInput(nextData, nextSkipped);
      await submitAndRedirect(payload);
    }
  };

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const nextSkipped = { ...skippedSteps, [currentStep.key]: false };
    setSkippedSteps(nextSkipped);
    triggerPulse(currentStep.encouragement, 320);

    await advanceOrFinish(formData, nextSkipped);
  };

  const handleSkipStep = async () => {
    if (loading) return;
    const clearedData: ProfileOnboardingData = {
      ...formData,
      [currentStep.key]: currentStep.key === "experience_years" ? null : "",
    };
    if (currentStep.key === "avatar_url") {
      setAvatarLoadFailed(false);
    }
    const nextSkipped = { ...skippedSteps, [currentStep.key]: true };
    setFormData(clearedData);
    setSkippedSteps(nextSkipped);
    triggerPulse("Skipped", 220);

    await advanceOrFinish(clearedData, nextSkipped);
  };

  const handleSkipWholeOnboarding = async () => {
    if (loading) return;
    await submitAndRedirect(ALL_NULL_PROFILE_INPUT);
  };

  const trimmedAvatar = formData.avatar_url.trim();
  const isValidImageUrl =
    !avatarLoadFailed &&
    (trimmedAvatar.startsWith("https://") ||
      trimmedAvatar.startsWith("http://") ||
      trimmedAvatar.startsWith("/"));

  const visibleError = dismissedError ? null : error;

  return (
    <main className="grid min-h-dvh w-full place-items-center overflow-x-hidden bg-white px-4 py-8 text-slate-900 selection:bg-purple-100 selection:text-purple-900">
      <ErrorToast
        error={visibleError}
        onDismiss={() => setDismissedError(true)}
      />

      <div className="flex w-full max-w-sm flex-col items-center justify-center rounded-3xl border border-slate-100 bg-white px-6 py-7 text-center shadow-sm">
        {/* Top Bar: Back + Progress Bar + Skip All */}
        <div className="mb-5 flex w-full items-center gap-3">
          {stepIndex > 0 ? (
            <button
              type="button"
              disabled={loading}
              onClick={() => setStepIndex((prev) => prev - 1)}
              aria-label="Previous step"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2.2}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 19.5L8.25 12l7.5-7.5"
                />
              </svg>
            </button>
          ) : (
            <Link
              href="/"
              aria-label="Back to start"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2.2}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 19.5L8.25 12l7.5-7.5"
                />
              </svg>
            </Link>
          )}

          {/* Progress Track */}
          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="relative h-3 flex-1 overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className="h-full rounded-full bg-purple-600 transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleSkipWholeOnboarding}
            className="shrink-0 cursor-pointer text-xs font-semibold text-slate-400 transition hover:text-purple-600 disabled:opacity-50"
          >
            Skip all
          </button>
        </div>

        {/* Chapter & Prompt */}
        <div className="mb-5 w-full space-y-1.5 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-3 py-1 text-[11px] font-semibold text-purple-700">
            <span>{currentStep.chapter}</span>
            <span className="text-purple-300">•</span>
            <span>
              {stepIndex + 1}/{STEPS.length}
            </span>
          </div>

          <h1 className="pt-1 text-xl font-bold tracking-tight text-slate-900">
            {currentStep.prompt}
          </h1>

          <p className="text-xs leading-relaxed text-slate-500">
            {currentStep.storyHint}
          </p>
        </div>

        {/* Interactive Step Card */}
        <form
          onSubmit={handleContinue}
          className="w-full rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-left shadow-2xs"
        >
          {currentStep.type === "text" && (
            <input
              type="text"
              value={String(formData[currentStep.key] ?? "")}
              onChange={(e) => {
                setSkippedSteps((prev) => ({
                  ...prev,
                  [currentStep.key]: false,
                }));
                setFormData((prev) => ({
                  ...prev,
                  [currentStep.key]: e.target.value,
                }));
              }}
              placeholder={currentStep.placeholder}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
            />
          )}

          {currentStep.type === "number" && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2">
              <button
                type="button"
                onClick={() => {
                  setSkippedSteps((prev) => ({
                    ...prev,
                    experience_years: false,
                  }));
                  setFormData((prev) => ({
                    ...prev,
                    experience_years: Math.max(
                      0,
                      (prev.experience_years ?? 0) - 1,
                    ),
                  }));
                }}
                aria-label="Decrease years of experience"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-base font-bold text-slate-700 transition hover:bg-slate-50"
              >
                −
              </button>

              <div className="text-center">
                <span className="text-xl font-bold text-slate-900">
                  {formData.experience_years ?? 0}
                </span>
                <span className="ml-1.5 text-xs font-medium text-slate-500">
                  {(formData.experience_years ?? 0) === 1 ? "year" : "years"}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSkippedSteps((prev) => ({
                    ...prev,
                    experience_years: false,
                  }));
                  setFormData((prev) => ({
                    ...prev,
                    experience_years: Math.min(
                      60,
                      (prev.experience_years ?? 0) + 1,
                    ),
                  }));
                }}
                aria-label="Increase years of experience"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-purple-200 bg-purple-50 text-base font-bold text-purple-700 transition hover:bg-purple-100"
              >
                +
              </button>
            </div>
          )}

          {currentStep.type === "avatar" && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-white">
                  {isValidImageUrl ? (
                    <Image
                      src={trimmedAvatar}
                      alt="Avatar preview"
                      fill
                      unoptimized
                      onError={() => setAvatarLoadFailed(true)}
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-purple-50 text-xs font-bold text-purple-600">
                      YOU
                    </div>
                  )}
                </div>
                <input
                  type="url"
                  value={formData.avatar_url}
                  onChange={(e) => {
                    setAvatarLoadFailed(false);
                    setSkippedSteps((prev) => ({
                      ...prev,
                      avatar_url: false,
                    }));
                    setFormData((prev) => ({
                      ...prev,
                      avatar_url: e.target.value,
                    }));
                  }}
                  placeholder={currentStep.placeholder}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
                />
              </div>
            </div>
          )}

          {currentStep.type === "textarea" && (
            <textarea
              rows={3}
              value={formData.bio}
              onChange={(e) => {
                setSkippedSteps((prev) => ({ ...prev, bio: false }));
                setFormData((prev) => ({ ...prev, bio: e.target.value }));
              }}
              placeholder={currentStep.placeholder}
              className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
            />
          )}

          {pulseMessage && (
            <p className="mt-2.5 text-center text-xs font-medium text-purple-700">
              {pulseMessage}
            </p>
          )}

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex w-full cursor-pointer items-center justify-center rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Saving..."
                : stepIndex === STEPS.length - 1
                  ? "Finish Profile"
                  : "Continue"}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleSkipStep}
              className="flex w-full cursor-pointer items-center justify-center rounded-xl py-2 text-xs font-semibold text-slate-500 transition hover:bg-white hover:text-slate-800 disabled:opacity-50"
            >
              Skip this step
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
