"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthService } from "@/api/hooks/useAuthService";
import { ErrorToast } from "@/components/ErrorToast";
import { getFieldError, PasswordToggleButton } from "@/components/AuthHelpers";

export default function Login() {
  const router = useRouter();
  const { login, error, loading } = useAuthService();

  const [dismissedError, setDismissedError] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (error) {
      setDismissedError(false);
    }
  }, [error]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDismissedError(false);
    const user = await login({ email, password });
    if (user) {
      router.push("/dashboard");
    }
  };

  const visibleError = dismissedError ? null : error;

  return (
    <main className="grid min-h-dvh w-full place-items-center overflow-x-hidden bg-white px-4 py-8 text-slate-900 selection:bg-purple-100 selection:text-purple-900">
      <ErrorToast
        error={visibleError}
        onDismiss={() => setDismissedError(true)}
      />

      <div className="flex w-full max-w-sm flex-col items-center justify-center rounded-3xl border border-slate-100 bg-white px-6 py-8 text-center shadow-sm">
        {/* Top Bar */}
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
            Welcome Back
          </span>
          <div className="w-9" />
        </div>

        {/* Title & Subtitle */}
        <div className="mb-6 space-y-1.5 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Log in
          </h1>
          <p className="text-xs leading-relaxed text-slate-500">
            Enter your credentials to access your workspace.
          </p>
        </div>

        {/* Inner Elevated Input Box */}
        <form
          onSubmit={handleSubmit}
          className="w-full rounded-2xl border border-slate-100 bg-slate-50/60 p-4 text-left shadow-xs"
        >
          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
              />
              {getFieldError(error, "email") && (
                <p className="mt-1 text-xs text-red-600">
                  {getFieldError(error, "email")}
                </p>
              )}
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-purple-600 hover:text-purple-700"
                >
                  Forgot?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
                />
                <PasswordToggleButton
                  showPassword={showPassword}
                  onToggle={() => setShowPassword((prev) => !prev)}
                />
              </div>
              {getFieldError(error, "password") && (
                <p className="mt-1 text-xs text-red-600">
                  {getFieldError(error, "password")}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-5 flex w-full cursor-pointer items-center justify-center rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Continue"}
          </button>
        </form>

        {/* Footer Switch */}
        <p className="mt-6 text-center text-xs text-slate-500">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-semibold text-purple-600 transition hover:text-purple-700"
          >
            Create Account
          </Link>
        </p>
      </div>
    </main>
  );
}
