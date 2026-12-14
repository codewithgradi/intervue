"use client";

import { useEffect, useState } from "react";
import type { LoginError } from "@/api/hooks/useAuthService";

interface ErrorToastProps {
  error: LoginError | null;
  onDismiss?: () => void;
  duration?: number;
}

function extractReadableError(err: LoginError): LoginError {
  let message = err.message;
  let errors = err.errors;

  if (typeof message === "string") {
    const trimmed = message.trim();
    if (trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed) as Partial<LoginError>;
        if (typeof parsed.message === "string" && parsed.message) {
          message = parsed.message;
        }
        if (!errors && Array.isArray(parsed.errors)) {
          errors = parsed.errors;
        }
      } catch {
        // Keep original message if not valid JSON
      }
    }
  }

  return { ...err, message, errors };
}

export function ErrorToast({
  error,
  onDismiss,
  duration = 5000,
}: ErrorToastProps) {
  const [visible, setVisible] = useState(false);
  const [renderedError, setRenderedError] = useState<LoginError | null>(null);

  useEffect(() => {
    if (!error) {
      setVisible(false);
      return;
    }

    setRenderedError(extractReadableError(error));
    const enterFrame = requestAnimationFrame(() => {
      setVisible(true);
    });

    const timer =
      duration > 0
        ? window.setTimeout(() => {
            setVisible(false);
            onDismiss?.();
          }, duration)
        : undefined;

    return () => {
      cancelAnimationFrame(enterFrame);
      if (timer) window.clearTimeout(timer);
    };
  }, [error, duration, onDismiss]);

  useEffect(() => {
    if (visible || !renderedError) return;
    const cleanup = window.setTimeout(() => {
      setRenderedError(null);
    }, 300);
    return () => window.clearTimeout(cleanup);
  }, [visible, renderedError]);

  if (!renderedError) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`fixed top-4 right-4 z-50 w-full max-w-sm max-w-[calc(100vw-2rem)] transition-all duration-300 ease-out ${
        visible
          ? "translate-x-0 opacity-100"
          : "pointer-events-none translate-x-full opacity-0"
      }`}
    >
      <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-white p-3.5 text-left shadow-lg shadow-slate-900/10">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
          <svg
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
              clipRule="evenodd"
            />
          </svg>
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-900">
            {renderedError.message}
          </p>
          {renderedError.errors && renderedError.errors.length > 0 && (
            <ul className="mt-1 space-y-0.5 text-[11px] text-red-600">
              {renderedError.errors.map((item, idx) => (
                <li key={`${item.field}-${idx}`}>{item.message}</li>
              ))}
            </ul>
          )}
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={() => {
              setVisible(false);
              onDismiss();
            }}
            aria-label="Dismiss error notification"
            className="cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
