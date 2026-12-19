"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useAuthService, type LoginError } from "@/api/hooks/useAuthService";
import { useEmailVerificationService } from "@/api/hooks/useEmailService";
import { ErrorToast } from "@/components/ErrorToast";
import { getFieldError, PasswordToggleButton } from "@/components/AuthHelpers";

export default function SignUp() {
  const { register, error: authError, loading: authLoading } = useAuthService();
  const {
    sendVerificationEmail,
    error: verifyError,
    loading: verifyLoading,
  } = useEmailVerificationService();

  const [dismissedError, setDismissedError] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [verificationSent, setVerificationSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const activeError = (authError ?? verifyError) as LoginError | null;

  useEffect(() => {
    if (activeError) {
      setDismissedError(false);
    }
  }, [activeError]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDismissedError(false);

    const res = await register({ name: fullName, email, password });
    if (!res) return;

    await sendVerificationEmail();
    setVerificationSent(true);
    setResendCooldown(60);
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || verifyLoading) return;
    setDismissedError(false);
    const res = await sendVerificationEmail();
    if (res) {
      setResendCooldown(60);
    }
  };

  const visibleError = dismissedError ? null : activeError;
  const isSubmitting = authLoading || verifyLoading;

  if (verificationSent) {
    return (
      <main className="grid min-h-dvh w-full place-items-center overflow-x-hidden bg-white px-4 py-8 text-slate-900">
        <ErrorToast
          error={visibleError}
          onDismiss={() => setDismissedError(true)}
        />

        <div className="flex w-full max-w-sm flex-col items-center justify-center rounded-3xl border border-slate-100 bg-white px-6 py-8 text-center shadow-sm">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.8}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
              />
            </svg>
          </div>

          <h1 className="mb-2 text-2xl font-bold tracking-tight text-slate-900">
            Verify your email
          </h1>
          <p className="mb-6 text-xs leading-relaxed text-slate-500">
            We sent a verification link to{" "}
            <span className="font-semibold text-slate-900">{email}</span>. Click
            the link in your inbox to continue to onboarding.
          </p>

          <button
            type="button"
            onClick={handleResend}
            disabled={resendCooldown > 0 || verifyLoading}
            className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {verifyLoading
              ? "Sending..."
              : resendCooldown > 0
                ? `Resend link in ${resendCooldown}s`
                : "Resend verification email"}
          </button>

          <p className="mt-6 text-center text-xs text-slate-500">
            Already verified?{" "}
            <Link
              href="/login"
              className="font-semibold text-emerald-600 transition hover:text-emerald-700"
            >
              Log in
            </Link>
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-dvh w-full place-items-center overflow-x-hidden bg-white px-4 py-8 text-slate-900 selection:bg-purple-100 selection:text-purple-900">
      <ErrorToast
        error={visibleError}
        onDismiss={() => setDismissedError(true)}
      />

      <div className="flex w-full max-w-sm flex-col items-center justify-center rounded-3xl border border-slate-100 bg-white px-6 py-8 text-center shadow-sm">
        <div className="mb-6 flex w-full items-center justify-between">
          <Link
            href="/"
            aria-label="Go back"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 19.5L8.25 12l7.5-7.5"
              />
            </svg>
          </Link>

          <span className="text-xs font-semibold tracking-wide text-purple-600">
            Create Account
          </span>

          <div className="w-9" />
        </div>

        <div className="mb-6 space-y-1.5 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Registration
          </h1>
          <p className="text-xs leading-relaxed text-slate-500">
            Enter your details below to set up your workspace.
          </p>
        </div>

        <form
          onSubmit={handleRegisterSubmit}
          className="w-full rounded-2xl border border-slate-100 bg-slate-50/60 p-4 text-left shadow-xs"
        >
          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="signup-name"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Full name
              </label>
              <input
                id="signup-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Morgan"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
              />
              {getFieldError(authError, "name") && (
                <p className="mt-1 text-xs text-red-600">
                  {getFieldError(authError, "name")}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Email address
              </label>
              <div className="relative">
                <input
                  id="signup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-9 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
                />
                {email.includes("@") && email.includes(".") && (
                  <span className="absolute top-1/2 right-3 -translate-y-1/2 text-emerald-500">
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                )}
              </div>
              {getFieldError(authError, "email") && (
                <p className="mt-1 text-xs text-red-600">
                  {getFieldError(authError, "email")}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
                />
                <PasswordToggleButton
                  showPassword={showPassword}
                  onToggle={() => setShowPassword((prev) => !prev)}
                />
              </div>
              {getFieldError(authError, "password") && (
                <p className="mt-1 text-xs text-red-600">
                  {getFieldError(authError, "password")}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-5 flex w-full cursor-pointer items-center justify-center rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Creating account..." : "Continue"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-purple-600 transition hover:text-purple-700"
          >
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
