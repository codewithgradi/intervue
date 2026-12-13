"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

export interface ProfileOnboardingData {
  headline: string;
  target_role: string;
  experience_years: number;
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
    chapter: "Chapter 1 · Your Banner",
    prompt: "What’s your one-line pitch?",
    storyHint:
      "Every great journey starts with a banner. How do you sum up what you do?",
    encouragement: "Sharp and memorable. Recruiters love a clear signal.",
    placeholder: "e.g. Full-Stack Engineer building .NET & React apps",
    type: "text",
    quickPicks: [
      "Full-Stack Software Engineer",
      "Backend & API Developer",
      "AI & Workflow Engineer",
    ],
  },
  {
    key: "target_role",
    chapter: "Chapter 2 · The Destination",
    prompt: "Which role are you aiming for next?",
    storyHint:
      "Pick the north star we should tailor your practice sessions and insights around.",
    encouragement: "Target locked. We’ll tune your roadmap toward that seat.",
    placeholder: "e.g. Software Engineer, Backend Developer",
    type: "text",
    quickPicks: [
      "Software Engineer",
      "Frontend Engineer",
      "Backend Engineer",
      "AI Engineer",
    ],
  },
  {
    key: "experience_years",
    chapter: "Chapter 3 · Battle-Tested XP",
    prompt: "How many years of experience do you have?",
    storyHint:
      "Whether you’re just leveling up from projects or shipping in production, every bit counts.",
    encouragement: "Solid foundation. Experience isn’t just time—it’s reps.",
    placeholder: "0",
    type: "number",
  },
  {
    key: "skills",
    chapter: "Chapter 4 · Your Toolkit",
    prompt: "Which skills are in your loadout?",
    storyHint:
      "List the languages, frameworks, or tools you reach for when solving real problems.",
    encouragement: "Strong stack. You can always add or trim this later.",
    placeholder: "e.g. C#, .NET, TypeScript, React, PostgreSQL",
    type: "text",
    quickPicks: ["C# / .NET", "TypeScript", "React / Next.js", "Python", "SQL"],
  },
  {
    key: "location",
    chapter: "Chapter 5 · Home Base",
    prompt: "Where are you based right now?",
    storyHint:
      "Helps with timezone alignment, local opportunities, and relevant context.",
    encouragement: "Pinned on the map.",
    placeholder: "e.g. Durban, South Africa",
    type: "text",
  },
  {
    key: "avatar_url",
    chapter: "Chapter 6 · Your Emblem",
    prompt: "Drop an avatar URL to represent you",
    storyHint:
      "Give your profile a face or emblem—or leave it blank and jump straight in.",
    encouragement: "Looking sharp. Instant recognition on your profile.",
    placeholder: "https://example.com/avatar.png",
    type: "avatar",
  },
  {
    key: "bio",
    chapter: "Chapter 7 · The Backstory",
    prompt: "Write a quick backstory for your profile",
    storyHint:
      "What are you building, learning, or excited about right now? Keep it human.",
    encouragement: "Story complete. Your profile is ready for action.",
    placeholder: "Share a few sentences about what drives your work...",
    type: "textarea",
  },
];

const INITIAL_PROFILE: ProfileOnboardingData = {
  headline: "",
  target_role: "",
  experience_years: 0,
  skills: "",
  location: "",
  avatar_url: "",
  bio: "",
};

export default function OnboardingPage() {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [skippedSteps, setSkippedSteps] = useState<Record<string, boolean>>({});
  const [formData, setFormData] =
    useState<ProfileOnboardingData>(INITIAL_PROFILE);
  const [pulseMessage, setPulseMessage] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const currentStep = STEPS[stepIndex];
  const progressPercent = Math.round(
    ((stepIndex + (completed ? 1 : 0)) / STEPS.length) * 100,
  );

  const advanceOrFinish = (nextData: ProfileOnboardingData) => {
    if (stepIndex < STEPS.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      setCompleted(true);
      // Replace with your API / Prisma profile mutation call
      console.log("Submitted profile payload:", nextData);
    }
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = { ...skippedSteps, [currentStep.key]: false };
    setSkippedSteps(updated);
    setPulseMessage(currentStep.encouragement);

    setTimeout(() => {
      setPulseMessage(null);
      advanceOrFinish(formData);
    }, 320);
  };

  const handleSkipStep = () => {
    const clearedData: ProfileOnboardingData = {
      ...formData,
      [currentStep.key]: currentStep.key === "experience_years" ? 0 : "",
    };
    setFormData(clearedData);
    setSkippedSteps((prev) => ({ ...prev, [currentStep.key]: true }));
    setPulseMessage("Skipped—you can fill this in anytime.");

    setTimeout(() => {
      setPulseMessage(null);
      advanceOrFinish(clearedData);
    }, 220);
  };

  const handleSkipWholeOnboarding = () => {
    // Sends minimal/default profile fields so user can skip straight into the app
    console.log("Skipped entire onboarding:", INITIAL_PROFILE);
    router.push("/dashboard");
  };

  const handleSkillChipToggle = (skill: string) => {
    const currentList = formData.skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const exists = currentList.some(
      (s) => s.toLowerCase() === skill.toLowerCase(),
    );
    const nextList = exists
      ? currentList.filter((s) => s.toLowerCase() !== skill.toLowerCase())
      : [...currentList, skill];

    setFormData((prev) => ({ ...prev, skills: nextList.join(", ") }));
  };

  const handleQuickPick = (value: string) => {
    setFormData((prev) => ({ ...prev, [currentStep.key]: value }));
  };

  const isValidImageUrl =
    formData.avatar_url.startsWith("https://") ||
    formData.avatar_url.startsWith("http://") ||
    formData.avatar_url.startsWith("/");

  return (
    <main className="grid min-h-dvh w-full place-items-center bg-white px-4 py-8 text-slate-900 selection:bg-purple-100 selection:text-purple-900">
      <div className="flex w-full max-w-sm flex-col items-center justify-center rounded-3xl border border-slate-100 bg-white px-6 py-7 text-center shadow-sm">
        {/* Top Bar: Back + Duolingo-style Progress Bar + Skip All */}
        <div className="mb-5 flex w-full items-center gap-3">
          {!completed && stepIndex > 0 ? (
            <button
              type="button"
              onClick={() => setStepIndex((prev) => prev - 1)}
              aria-label="Previous step"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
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
          <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-purple-600 transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <button
            type="button"
            onClick={handleSkipWholeOnboarding}
            className="shrink-0 cursor-pointer text-xs font-semibold text-slate-400 transition hover:text-purple-600"
          >
            Skip all
          </button>
        </div>

        {!completed ? (
          <>
            {/* Storytelling Chapter & Prompt */}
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
              {/* Quick-pick suggestions for role/headline */}
              {currentStep.quickPicks && currentStep.type === "text" && (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {currentStep.quickPicks.map((item) => {
                    const active = formData[currentStep.key] === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleQuickPick(item)}
                        className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? "border-purple-600 bg-purple-600 text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:border-purple-300 hover:text-purple-700"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Interactive skill toggle chips */}
              {currentStep.type === "text" &&
                currentStep.key === "skills" &&
                currentStep.quickPicks && (
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {currentStep.quickPicks.map((skill) => {
                      const selected = formData.skills
                        .toLowerCase()
                        .split(",")
                        .map((s) => s.trim())
                        .includes(skill.toLowerCase());
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => handleSkillChipToggle(skill)}
                          className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            selected
                              ? "border-purple-600 bg-purple-600 text-white"
                              : "border-slate-200 bg-white text-slate-600 hover:border-purple-300 hover:text-purple-700"
                          }`}
                        >
                          {selected ? "✓ " : "+ "}
                          {skill}
                        </button>
                      );
                    })}
                  </div>
                )}

              {/* Field Renderer by Type */}
              {currentStep.type === "text" && (
                <input
                  type="text"
                  value={String(formData[currentStep.key])}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      [currentStep.key]: e.target.value,
                    }))
                  }
                  placeholder={currentStep.placeholder}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
                />
              )}

              {currentStep.type === "number" && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        experience_years: Math.max(
                          0,
                          prev.experience_years - 1,
                        ),
                      }))
                    }
                    aria-label="Decrease years of experience"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-base font-bold text-slate-700 transition hover:bg-slate-50"
                  >
                    −
                  </button>

                  <div className="text-center">
                    <span className="text-xl font-bold text-slate-900">
                      {formData.experience_years}
                    </span>
                    <span className="ml-1.5 text-xs font-medium text-slate-500">
                      {formData.experience_years === 1 ? "year" : "years"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        experience_years: Math.min(
                          50,
                          prev.experience_years + 1,
                        ),
                      }))
                    }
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
                          src={formData.avatar_url}
                          alt="Avatar preview"
                          fill
                          unoptimized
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
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          avatar_url: e.target.value,
                        }))
                      }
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
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, bio: e.target.value }))
                  }
                  placeholder={currentStep.placeholder}
                  className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
                />
              )}

              {/* Encouraging Feedback Pill */}
              {pulseMessage && (
                <p className="mt-2.5 text-center text-xs font-medium text-purple-700">
                  {pulseMessage}
                </p>
              )}

              {/* Primary Continue + Skip This Step */}
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="submit"
                  className="flex w-full cursor-pointer items-center justify-center rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 active:scale-[0.99]"
                >
                  {stepIndex === STEPS.length - 1
                    ? "Finish Profile"
                    : "Continue"}
                </button>

                <button
                  type="button"
                  onClick={handleSkipStep}
                  className="flex w-full cursor-pointer items-center justify-center rounded-xl py-2 text-xs font-semibold text-slate-500 transition hover:bg-white hover:text-slate-800"
                >
                  Skip this step
                </button>
              </div>
            </form>
          </>
        ) : (
          /* Completion Summary Screen */
          <div className="w-full space-y-5 text-center">
            <div className="space-y-1.5">
              <span className="inline-block rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
                Quest Complete
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Your profile is ready
              </h1>
              <p className="text-xs leading-relaxed text-slate-500">
                Anything you skipped can be filled in later from your profile
                settings.
              </p>
            </div>

            <div className="space-y-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-left text-xs">
              <div className="flex justify-between gap-2">
                <span className="font-medium text-slate-500">Headline</span>
                <span className="truncate font-semibold text-slate-800">
                  {skippedSteps.headline || !formData.headline
                    ? "Skipped"
                    : formData.headline}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-medium text-slate-500">Target Role</span>
                <span className="truncate font-semibold text-slate-800">
                  {skippedSteps.target_role || !formData.target_role
                    ? "Skipped"
                    : formData.target_role}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-medium text-slate-500">Experience</span>
                <span className="font-semibold text-slate-800">
                  {skippedSteps.experience_years
                    ? "Skipped (0 yrs)"
                    : `${formData.experience_years} ${formData.experience_years === 1 ? "yr" : "yrs"}`}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-medium text-slate-500">Skills</span>
                <span className="truncate font-semibold text-slate-800">
                  {skippedSteps.skills || !formData.skills
                    ? "Skipped"
                    : formData.skills}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-medium text-slate-500">Location</span>
                <span className="truncate font-semibold text-slate-800">
                  {skippedSteps.location || !formData.location
                    ? "Skipped"
                    : formData.location}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-medium text-slate-500">Avatar</span>
                <span className="truncate font-semibold text-slate-800">
                  {skippedSteps.avatar_url || !formData.avatar_url
                    ? "Skipped"
                    : "Added"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-medium text-slate-500">Bio</span>
                <span className="truncate font-semibold text-slate-800">
                  {skippedSteps.bio || !formData.bio ? "Skipped" : "Added"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="flex w-full cursor-pointer items-center justify-center rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700"
            >
              Enter Workspace
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
