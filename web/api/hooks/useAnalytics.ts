"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import {
  analyticsService,
  type AnalyticsOverview,
  type AnalyticsRange,
} from "@/api/services/analyticsService";

export function useAnalytics(initialRange: AnalyticsRange = "30d") {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsOverview | null>(
    null,
  );
  const [range, setRange] = useState<AnalyticsRange>(initialRange);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const rangeRef = useRef<AnalyticsRange>(initialRange);

  const fetchOverview = useCallback(async (targetRange?: AnalyticsRange) => {
    const nextRange = targetRange ?? rangeRef.current;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    rangeRef.current = nextRange;
    setRange(nextRange);
    setError(null);
    setLoadingAnalytics(true);

    try {
      const result = await analyticsService.getOverview(
        nextRange,
        controller.signal,
      );
      if (!controller.signal.aborted) {
        setAnalyticsData(result);
      }
      return result;
    } catch (err) {
      if (controller.signal.aborted) {
        return null;
      }
      const message =
        err instanceof Error ? err.message : "Failed to load analytics.";
      setError(message);
      throw err;
    } finally {
      if (!controller.signal.aborted) {
        setLoadingAnalytics(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchOverview(initialRange).catch(() => {});
    return () => {
      abortRef.current?.abort();
    };
  }, [fetchOverview, initialRange]);

  return {
    analyticsData,
    range,
    setRange,
    loadingAnalytics,
    error,
    setError,
    fetchOverview,
  };
}
