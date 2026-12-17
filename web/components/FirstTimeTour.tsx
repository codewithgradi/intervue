"use client";

import { useEffect, useState } from "react";
import { useOnboardingTour } from "@/api/hooks/useOnboardingTour";
import { INTERVUE_TOUR_STEPS } from "./tour-steps";

interface FirstTimeTourProps {
  initialHasCompletedTour?: boolean;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function FirstTimeTour({ initialHasCompletedTour }: FirstTimeTourProps) {
  const {
    isReady,
    isOpen,
    stepIndex,
    isFirstStep,
    isLastStep,
    isSaving,
    nextStep,
    prevStep,
    finishTour,
  } = useOnboardingTour({
    totalSteps: INTERVUE_TOUR_STEPS.length,
    initialHasCompletedTour,
  });

  const [rect, setRect] = useState<SpotlightRect | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setRect(null);
      return;
    }

    const current = INTERVUE_TOUR_STEPS[stepIndex];
    if (!current) return;

    const updateRect = () => {
      const el = document.querySelector<HTMLElement>(
        `[data-tour="${current.target}"]`,
      );
      if (!el) {
        setRect(null);
        return;
      }

      const r = el.getBoundingClientRect();
      const padding = 8;

      setRect({
        top: r.top - padding,
        left: r.left - padding,
        width: r.width + padding * 2,
        height: r.height + padding * 2,
      });
    };

    const el = document.querySelector<HTMLElement>(
      `[data-tour="${current.target}"]`,
    );

    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    // Measure immediately and again after smooth scroll settles
    updateRect();
    const timer = window.setTimeout(updateRect, 350);

    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, true);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect, true);
    };
  }, [isOpen, stepIndex]);

  if (!isReady || !isOpen) return null;

  const step = INTERVUE_TOUR_STEPS[stepIndex];

  return (
    <>
      {/* Click blocker + full-screen backdrop when no element is matched */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-40 transition-opacity duration-200 ${
          rect ? "bg-transparent" : "bg-slate-900/55 backdrop-blur-[2px]"
        }`}
      />

      {/* Spotlight cutout ring over the active target */}
      {rect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-40 rounded-2xl ring-2 ring-purple-500 transition-all duration-300 ease-out"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.55)",
          }}
        />
      )}

      {/* Tour Card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="First-time guided tour"
        className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-sm rounded-2xl border border-purple-100 bg-white p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700">
            {stepIndex + 1} / {INTERVUE_TOUR_STEPS.length}
          </span>

          <button
            type="button"
            onClick={() => void finishTour()}
            disabled={isSaving}
            className="text-xs font-medium text-gray-500 hover:text-gray-800 disabled:opacity-50"
          >
            Skip tour
          </button>
        </div>

        <h3 className="mt-3 text-base font-semibold text-gray-900">
          {step.title}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-gray-600">
          {step.description}
        </p>

        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={prevStep}
            disabled={isFirstStep || isSaving}
            className="rounded-xl border border-gray-200 px-3.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Back
          </button>

          <button
            type="button"
            onClick={nextStep}
            disabled={isSaving}
            className="rounded-xl bg-purple-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
          >
            {isLastStep ? "Finish" : "Next"}
          </button>
        </div>
      </div>
    </>
  );
}
