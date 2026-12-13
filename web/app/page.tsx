import Image from "next/image";
import Link from "next/link";

export default function HomePage() {
  return (
    <main className="grid min-h-dvh w-full place-items-center bg-white px-4 py-8 text-slate-900">
      <div className="flex w-full max-w-sm flex-col items-center justify-between rounded-3xl border border-slate-100 bg-white px-6 pt-10 pb-8 text-center shadow-sm">
        {/* Top Illustration / Image */}
        <div className="relative mb-8 h-48 w-48 overflow-hidden rounded-full bg-purple-50/70">
          <Image
            src="/hero.jpg"
            alt="Getting started illustration"
            fill
            priority
            className="object-contain p-3"
          />
        </div>

        {/* Heading & Supporting Copy */}
        <div className="space-y-3">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Build faster, launch smarter and scale effortlessly.
          </h1>
          <p className="text-sm leading-relaxed text-slate-500">
            Set up your workspace in minutes and streamline your workflow from
            day one.
          </p>
        </div>

        {/* Optional Step / Slide Dots */}
        <div
          className="my-7 flex items-center justify-center gap-2"
          aria-hidden="true"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-slate-200" />
          <span className="h-1.5 w-1.5 rounded-full bg-slate-200" />
          <span className="h-1.5 w-4 rounded-full bg-purple-600" />
        </div>

        {/* Bottom Actions */}
        <div className="flex w-full flex-col gap-3">
          <Link
            href="/login"
            className="flex w-full items-center justify-center rounded-xl bg-purple-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 active:scale-[0.99]"
          >
            Get Started
          </Link>
        </div>
      </div>
    </main>
  );
}
