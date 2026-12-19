"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEmailVerificationService } from "@/api/hooks/useEmailService";
import { ErrorToast } from "@/components/ErrorToast";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { verifyEmail, loading, error } = useEmailVerificationService();

  const [dismissedError, setDismissedError] = useState(false);
  const [status, setStatus] = useState<"verifying" | "success" | "invalid">(
    "verifying",
  );
  const hasAttempted = useRef(false);

  useEffect(() => {
    if (error) setDismissedError(false);
  }, [error]);

  useEffect(() => {
    if (hasAttempted.current) return;

    const email = searchParams.get("email");
    const token = searchParams.get("token");

    if (!email || !token) {
      setStatus("invalid");
      return;
    }

    hasAttempted.current = true;

    void (async () => {
      const res = await verifyEmail(email, token);
      if (!res?.verified) {
        setStatus("invalid");
        return;
      }

      setStatus("success");
      router.refresh();
      router.replace("/onboarding");
    })();
  }, [router, searchParams, verifyEmail]);

  const visibleError = dismissedError ? null : error;

  return (
    <main className="grid min-h-dvh w-full place-items-center bg-white px-4 py-8 text-slate-900">
      <ErrorToast
        error={visibleError}
        onDismiss={() => setDismissedError(true)}
      />

      <div className="flex w-full max-w-sm flex-col items-center rounded-3xl border border-slate-100 bg-white px-6 py-8 text-center shadow-sm">
        {loading || status === "verifying" ? (
          <>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Verifying your email...
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              Please wait while we confirm your verification link.
            </p>
          </>
        ) : status === "success" ? (
          <>
            <h1 className="text-xl font-bold tracking-tight text-emerald-700">
              Email verified
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              Redirecting you to onboarding...
            </p>
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Verification failed
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              This link is missing parameters, expired, or already used.
            </p>
            <Link
              href="/signup"
              className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-700"
            >
              Back to sign up
            </Link>
          </>
        )}
      </div>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-dvh w-full place-items-center bg-white px-4 py-8 text-slate-900">
          <div className="flex w-full max-w-sm flex-col items-center rounded-3xl border border-slate-100 bg-white px-6 py-8 text-center shadow-sm">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Verifying your email...
            </h1>
          </div>
        </main>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
