"use client";

import { useCallback, useEffect, useState } from "react";
import {
  onboardingService,
  type TourStatus,
} from "@/api/services/onboardingService";

interface UseOnboardingTourOptions {
  /** Total number of steps in your tour */
  totalSteps: number;
  /** Optional: pass from Server Component or auth context to skip initial GET */
  initialHasCompletedTour?: boolean;
}

export function useOnboardingTour({
  totalSteps,
  initialHasCompletedTour,
}: UseOnboardingTourOptions) {
  const hasInitial = typeof initialHasCompletedTour === "boolean";

  const [isReady, setIsReady] = useState(hasInitial);
  const [isOpen, setIsOpen] = useState(
    hasInitial ? !initialHasCompletedTour : false,
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hasInitial) return;

    let active = true;
    onboardingService
      .getTourStatus()
      .then((status: TourStatus) => {
        if (active) {
          setIsOpen(!status.hasCompletedTour);
        }
      })
      .catch(() => {
        if (active) {
          setIsOpen(false);
        }
      })
      .finally(() => {
        if (active) {
          setIsReady(true);
        }
      });

    return () => {
      active = false;
    };
  }, [hasInitial]);

  const finishTour = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);
    setError(null);
    setIsOpen(false);

    try {
      await onboardingService.completeTour();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save tour completion",
      );
    } finally {
      setIsSaving(false);
    }
  }, [isSaving]);

  const replayTour = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);
    setError(null);

    try {
      await onboardingService.setTourCompleted(false);
      setStepIndex(0);
      setIsReady(true);
      setIsOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset tour");
    } finally {
      setIsSaving(false);
    }
  }, [isSaving]);

  useEffect(() => {
    const handleReplay = () => {
      void replayTour();
    };

    window.addEventListener("intervue:replay-tour", handleReplay);
    return () => {
      window.removeEventListener("intervue:replay-tour", handleReplay);
    };
  }, [replayTour]);

  const nextStep = useCallback(() => {
    if (stepIndex < totalSteps - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      void finishTour();
    }
  }, [stepIndex, totalSteps, finishTour]);

  const prevStep = useCallback(() => {
    setStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  return {
    isReady,
    isOpen,
    stepIndex,
    isFirstStep: stepIndex === 0,
    isLastStep: stepIndex === totalSteps - 1,
    isSaving,
    error,
    nextStep,
    prevStep,
    finishTour,
    replayTour,
  };
}
