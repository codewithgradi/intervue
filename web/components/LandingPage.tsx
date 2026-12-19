"use client";

import { useEffect, useState } from "react";

const VIDEO_URL = process.env.NEXT_PUBLIC_INTERVUE_DEMO_VIDEO_URL ?? "/videos/intervue-demo.mp4";

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  const paths: Record<string, React.ReactNode> = {
    arrow: (
      <>
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </>
    ),
    play: <path d="m8 5 12 7-12 7V5Z" fill="currentColor" stroke="none" />,
    close: (
      <>
        <path d="m18 6-12 12" />
        <path d="m6 6 12 12" />
      </>
    ),
    menu: (
      <>
        <path d="M4 7h16" />
        <path d="M4 12h16" />
        <path d="M4 17h16" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    mic: (
      <>
        <rect x="9" y="2" width="6" height="12" rx="3" />
        <path d="M5 10v2a7 7 0 0 0 14 0v-2" />
        <path d="M12 19v3" />
      </>
    ),
    sparkle: (
      <>
        <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    headphones: (
      <>
        <path d="M3 14v-2a9 9 0 0 1 18 0v2" />
        <rect x="3" y="13" width="5" height="8" rx="2" />
        <rect x="16" y="13" width="5" height="8" rx="2" />
      </>
    ),
  };

  return <svg {...common}>{paths[name] || paths.sparkle}</svg>;
}

function getVideo(url: string) {
  if (!url) return null;

  // Handle local/relative video files (e.g. /videos/intervue-demo.mp4)
  if (url.startsWith("/") && /\.(mp4|webm|ogg)$/i.test(url.split("?")[0])) {
    return { type: "video", src: url };
  }

  try {
    const parsed = new URL(url);

    if (
      parsed.hostname.includes("youtube.com") ||
      parsed.hostname.includes("youtu.be")
    ) {
      const id = parsed.hostname.includes("youtu.be")
        ? parsed.pathname.slice(1)
        : parsed.searchParams.get("v") || parsed.pathname.split("/embed/")[1];

      return id
        ? {
            type: "iframe",
            src: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`,
          }
        : null;
    }

    if (parsed.hostname.includes("vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean).pop();

      return id && /^\d+$/.test(id)
        ? {
            type: "iframe",
            src: `https://player.vimeo.com/video/${id}?autoplay=1`,
          }
        : null;
    }

    if (/\.(mp4|webm|ogg)$/i.test(parsed.pathname)) {
      return { type: "video", src: url };
    }
  } catch {
    return null;
  }

  return null;
}

const features = [
  {
    number: "01",
    icon: "headphones",
    title: "Real voice conversations",
    description:
      "Forget typing answers. Speak naturally with an AI interviewer that listens, understands and responds in real time.",
  },
  {
    number: "02",
    icon: "sparkle",
    title: "Intelligent follow-ups",
    description:
      "Experience interviews that adapt to your answers, challenge your thinking and feel closer to the real thing.",
  },
  {
    number: "03",
    icon: "check",
    title: "Structured STAR feedback",
    description:
      "Understand exactly how you performed with Situation, Task, Action and Result analysis.",
  },
  {
    number: "04",
    icon: "clock",
    title: "Practice on your schedule",
    description:
      "Build your confidence whenever you want. Your personal interview coach is always ready.",
  },
];

const steps = [
  {
    number: "01",
    title: "Choose your interview",
    description:
      "Select your target role, interview type and experience level. We'll prepare an interview tailored to your goals.",
  },
  {
    number: "02",
    title: "Speak with your AI interviewer",
    description:
      "Answer questions out loud, think on your feet and experience a natural conversation with intelligent follow-ups.",
  },
  {
    number: "03",
    title: "Get better with every session",
    description:
      "Review your performance, understand your STAR scorecard and identify exactly where you can improve.",
  },
];

const faqs = [
  {
    question: "What is Intervue?",
    answer:
      "Intervue is an AI-powered mock interview platform where you practice spoken interviews and receive structured feedback on your answers.",
  },
  {
    question: "Do I need to type my answers?",
    answer:
      "No. Intervue is designed around voice-to-voice conversations. You speak naturally, and your AI interviewer responds to keep the interview flowing.",
  },
  {
    question: "What is STAR feedback?",
    answer:
      "STAR stands for Situation, Task, Action and Result. It is a framework for structuring behavioral interview answers. Intervue uses it to help you understand and improve your responses.",
  },
  {
    question: "Can I practice for different job roles?",
    answer:
      "Yes. You can prepare for different roles and interview types, including behavioral and technical interviews, depending on the sessions available in your account.",
  },
  {
    question: "Can I practice whenever I want?",
    answer:
      "Intervue is designed to let you practice on your own schedule, giving you a judgment-free environment to improve.",
  },
];

export default function IntervueLanding() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  const video = getVideo(VIDEO_URL);

  useEffect(() => {
    if (!videoOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setVideoOpen(false);
    };

    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [videoOpen]);

  const closeMenu = () => setMenuOpen(false);

  const openVideo = () => {
    closeMenu();
    setVideoOpen(true);
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[#fafaff] font-sans text-[#11143f]">
      {/* NAVIGATION */}
      <header className="relative z-40 bg-[#f0f0ff]">
        <div className="mx-auto flex h-[76px] max-w-[1200px] items-center justify-between px-6 lg:px-10">
          <a href="#" className="flex items-center gap-2.5">
            <span className="relative flex h-7 w-7 -skew-x-12 items-center">
              <span className="h-6 w-2 bg-[#11143f]" />
              <span className="ml-1 mt-1 h-4 w-2 bg-[#6156d9]" />
            </span>
            <span className="font-heading text-[22px] font-extrabold tracking-[-1.2px]">
              intervue<span className="text-[#6156d9]">.</span>
            </span>
          </a>

          <nav className="hidden items-center gap-8 md:flex">
            {[
              ["Features", "#features"],
              ["How it works", "#how-it-works"],
              ["Your results", "#feedback"],
              ["About", "#about"],
              ["FAQ", "#faq"],
            ].map(([label, href]) => (
              <a
                key={label}
                href={href}
                className="text-[13px] font-medium text-[#44445f] transition hover:text-[#6156d9]"
              >
                {label}
              </a>
            ))}
          </nav>

          <a
            href="/signup"
            className="hidden items-center gap-3 rounded-lg bg-[#11143f] px-5 py-3 text-[12px] font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#4035a7] md:flex"
          >
            Start for free <Icon name="arrow" size={15} />
          </a>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="grid h-10 w-10 place-items-center rounded-lg border border-[#e0def5] bg-white md:hidden"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
          >
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
        </div>

        {menuOpen && (
          <nav className="absolute left-0 right-0 top-full flex flex-col gap-5 border-t border-[#e8e6f6] bg-white px-7 py-7 shadow-xl md:hidden">
            {[
              ["Features", "#features"],
              ["How it works", "#how-it-works"],
              ["Your results", "#feedback"],
              ["About", "#about"],
              ["FAQ", "#faq"],
            ].map(([label, href]) => (
              <a
                key={label}
                href={href}
                onClick={closeMenu}
                className="text-sm font-medium"
              >
                {label}
              </a>
            ))}

            <a
              href="/signup"
              className="flex items-center justify-center gap-2 rounded-lg bg-[#11143f] py-3 font-bold text-white"
            >
              Start for free <Icon name="arrow" size={16} />
            </a>
          </nav>
        )}
      </header>

      {/* HERO */}
      <section className="relative bg-[#f0f0ff]">
        <div className="pointer-events-none absolute -left-40 top-20 h-[500px] w-[500px] rounded-full bg-[#c9bfff]/30 blur-[110px]" />
        <div className="pointer-events-none absolute -right-40 top-10 h-[500px] w-[500px] rounded-full bg-[#d8d1ff]/40 blur-[120px]" />

        <div className="relative mx-auto grid max-w-[1200px] items-center gap-14 px-6 pb-20 pt-20 md:grid-cols-2 lg:px-10 lg:pb-24 lg:pt-24">
          {/* HERO CONTENT */}
          <div className="relative z-10">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white bg-white/80 px-3.5 py-2 text-[10px] font-bold tracking-[1.2px] text-[#6156d9]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8175ed]" />
              YOUR PERSONAL AI INTERVIEW COACH
            </div>

            <h1 className="max-w-[620px] font-heading text-[46px] font-extrabold leading-[1.1] tracking-[-2.8px] sm:text-[58px] lg:text-[65px]">
              Don't just prepare.
              <br />
              <span className="text-[#6156d9]">Perform.</span>
              <br />
              With confidence.
            </h1>

            <p className="mt-7 max-w-[455px] text-[14px] leading-[1.9] text-[#73738e] sm:text-[15px]">
              Real interviews. Real conversations. Real improvement. Practice
              speaking with an AI interviewer and get personalized feedback that
              makes your next interview your best one.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <a
                href="/signup"
                className="inline-flex min-h-[50px] items-center gap-3 rounded-lg bg-[#dfff70] px-5 text-[13px] font-extrabold text-[#11143f] shadow-sm transition hover:-translate-y-1 hover:bg-[#c9f34f] hover:shadow-lg"
              >
                Start practicing for free
                <Icon name="arrow" size={17} />
              </a>

              <button
                onClick={openVideo}
                className="flex items-center gap-3 text-[13px] font-bold text-[#11143f]"
              >
                <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-[#6156d9] shadow-sm transition hover:scale-110">
                  <Icon name="play" size={15} />
                </span>
                Watch demo
              </button>
            </div>

            <div className="mt-5 flex items-center gap-2 text-[11px] text-[#85849f]">
              <span className="font-bold text-[#6156d9]">✓</span>
              No credit card required
              <span className="mx-1">·</span>
              Practice anytime
            </div>

            <div className="mt-10 flex items-center gap-3">
              <div className="flex -space-x-2">
                {["G", "A", "M", "+"].map((letter, index) => (
                  <span
                    key={letter}
                    className={`grid h-8 w-8 place-items-center rounded-full border-2 border-[#f0f0ff] text-[10px] font-bold text-[#11143f] ${
                      [
                        "bg-[#c9e7d6]",
                        "bg-[#f1d6d2]",
                        "bg-[#e4d7ff]",
                        "bg-white",
                      ][index]
                    }`}
                  >
                    {letter}
                  </span>
                ))}
              </div>
              <span className="text-[11px] text-[#85849f]">
                Built for your next career move
              </span>
            </div>
          </div>

          {/* HERO PRODUCT MOCKUP */}
          <div className="relative mx-auto flex min-h-[420px] w-full max-w-[530px] items-center justify-center">
            <div className="absolute h-[380px] w-[380px] rounded-full border border-[#8175ed]/15" />
            <div className="absolute h-[470px] w-[470px] rounded-full border border-[#8175ed]/10" />

            <div className="absolute right-0 top-2 z-20 flex items-center gap-2 rounded-lg bg-white px-4 py-3 text-[9px] font-bold tracking-wider shadow-lg">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              LIVE INTERVIEW
            </div>

            <div className="relative z-10 w-full max-w-[450px] overflow-hidden rounded-2xl border-[6px] border-[#292836] bg-[#11111c] text-white shadow-[0_35px_75px_rgba(28,24,79,0.25)]">
              <div className="flex items-center justify-between border-b border-[#30303c] px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-7 w-7 place-items-center rounded-md bg-[#7569e6] text-sm font-bold">
                    i.
                  </span>
                  <span className="text-[13px] font-bold">intervue</span>
                </div>
                <span className="flex items-center gap-2 text-[10px] text-[#aaaabe]">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                  Live session
                </span>
              </div>

              <div className="p-4 sm:p-5">
                <div className="mb-7 flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#796de4] to-[#4437a7] text-xs font-bold">
                    AI
                  </div>
                  <div>
                    <p className="text-xs font-bold">AI Interviewer</p>
                    <p className="mt-1 text-[10px] text-[#9696aa]">
                      Software Engineer Interview
                    </p>
                  </div>
                </div>

                <p className="mb-2 text-[9px] font-bold tracking-widest text-[#9b91f1]">
                  QUESTION 03 OF 08
                </p>

                <div className="rounded-lg bg-[#20202d] p-4 text-[12px] leading-7 text-[#e5e5f0]">
                  <span className="mb-1 block text-2xl text-[#a49af9]">“</span>
                  Tell me about a time you faced a challenging technical problem
                  and how you approached solving it.
                </div>

                <div className="my-5 flex items-center gap-3 text-[9px] tracking-widest text-[#87879e]">
                  <span className="h-px flex-1 bg-[#30303c]" />
                  YOUR RESPONSE
                  <span className="h-px flex-1 bg-[#30303c]" />
                </div>

                <div className="rounded-lg border border-[#343344] bg-[#1a1a27] p-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-[#39365f] text-[10px]">
                      Y
                    </span>
                    <span className="text-[10px] font-bold">Your answer</span>
                    <span className="ml-auto flex items-center gap-1.5 text-[9px] text-[#f28b9a]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#e67a91]" />
                      Recording
                    </span>
                  </div>

                  <div className="my-4 flex h-12 items-center justify-between gap-[3px]">
                    {Array.from({ length: 39 }).map((_, i) => {
                      const height = Number(
                        (12 + Math.abs(Math.sin(i * 1.7)) * 35).toFixed(2),
                      );
                      return (
                        <span
                          key={i}
                          className="w-[3px] rounded-full bg-[#8f83f1]"
                          style={{ height: `${height}px` }}
                        />
                      );
                    })}
                  </div>

                  <div className="flex justify-between text-[9px] text-[#88889f]">
                    <span>Listening to your response...</span>
                    <span>00:42</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-3 rounded-lg bg-[#29283d] p-3 text-[10px] text-[#c7c4eb]">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#7669dd]">
                    <Icon name="mic" size={16} />
                  </span>
                  Speak naturally. I'm listening.
                  <span className="ml-auto text-[#a89cff]">▂ ▅ ▃ ▆</span>
                </div>
              </div>
            </div>

            {/* FLOATING PERFORMANCE CARD */}
            <div className="absolute -bottom-3 -right-1 z-20 w-[175px] rounded-xl border border-[#eeeefa] bg-white p-4 shadow-xl sm:-right-4">
              <p className="text-[8px] font-extrabold tracking-wider text-[#7b779a]">
                ✳ PERFORMANCE INSIGHT
              </p>
              <div className="mt-2">
                <strong className="font-heading text-3xl">85</strong>
                <span className="text-xs text-[#9291aa]"> / 100</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#ecebfa]">
                <div className="h-full w-[85%] rounded-full bg-[#7669dc]" />
              </div>
              <p className="mt-2 text-[9px] text-[#77768e]">
                Great use of specific examples!
              </p>
            </div>

            {/* FLOATING STAR CARD */}
            <div className="absolute -bottom-1 -left-2 z-20 flex items-center gap-3 rounded-xl border border-[#eeeefa] bg-white p-3 shadow-xl sm:-left-5">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#f0edff] text-lg text-[#6156d9]">
                ✦
              </span>
              <div>
                <p className="text-[10px] font-bold">STAR analysis</p>
                <p className="mt-1 text-[9px] text-[#8b89a1]">
                  Structured feedback
                </p>
              </div>
              <span className="text-sm text-green-500">✓</span>
            </div>
          </div>
        </div>

        <div className="border-t border-[#5046a0]/10">
          <div className="mx-auto flex h-[58px] max-w-[1200px] items-center justify-between px-6 text-[8px] font-bold tracking-[1.5px] text-[#82819e] sm:px-10 sm:text-[9px]">
            <span>THE SMARTER WAY TO PREPARE</span>
            <span className="mx-5 h-px flex-1 bg-[#5046a0]/15" />
            <span>LISTEN. PRACTICE. IMPROVE.</span>
          </div>
        </div>
      </section>

      {/* VALUE PROPOSITION */}
      <section className="border-b border-[#eeeefa] bg-white">
        <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-y-8 px-6 py-10 sm:grid-cols-4 lg:px-10">
          {[
            ["Real-time", "Voice conversations"],
            ["STAR", "Structured feedback"],
            ["24/7", "Practice on your schedule"],
            ["Your pace", "Personal improvement"],
          ].map(([value, label], index) => (
            <div
              key={value}
              className={`text-center ${
                index !== 3 ? "sm:border-r sm:border-[#eaeaf3]" : ""
              }`}
            >
              <p className="font-heading text-2xl font-extrabold text-[#6156d9]">
                {value}
              </p>
              <p className="mt-1 text-[11px] text-[#85849e]">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="bg-[#fafaff] px-6 py-24 lg:px-10">
        <div className="mx-auto max-w-[1200px]">
          <div className="mx-auto mb-14 max-w-[650px] text-center">
            <div className="mb-5 inline-flex items-center gap-2 text-[10px] font-bold tracking-[1.3px] text-[#655bd0]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8a7bea]" />
              WHY INTERVUE
            </div>
            <h2 className="font-heading text-4xl font-extrabold leading-tight tracking-[-2px] sm:text-5xl">
              More than practice.
              <br />
              <span className="text-[#6156d9]">A better way to prepare.</span>
            </h2>
            <p className="mx-auto mt-5 max-w-[560px] text-sm leading-7 text-[#77768f]">
              Reading interview questions won't prepare you for the pressure of
              answering them. Intervue helps you practice the part that matters
              most.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <article
                key={feature.number}
                className="group rounded-xl border border-[#ececf5] bg-white p-6 transition duration-300 hover:-translate-y-2 hover:border-[#c9c2f5] hover:shadow-xl hover:shadow-[#322d82]/5"
              >
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#f0efff] text-[#6156d9]">
                    <Icon name={feature.icon} size={21} />
                  </span>
                  <span className="text-[11px] font-bold text-[#b6b4ca]">
                    {feature.number}
                  </span>
                </div>

                <h3 className="mt-7 font-heading text-[16px] font-bold">
                  {feature.title}
                </h3>
                <p className="mt-3 text-xs leading-7 text-[#818097]">
                  {feature.description}
                </p>
                <div className="mt-5 text-[#6156d9] transition group-hover:translate-x-2">
                  <Icon name="arrow" size={18} />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="bg-[#f0f0ff] px-6 py-24 lg:px-10">
        <div className="mx-auto grid max-w-[1200px] items-center gap-14 lg:grid-cols-[0.85fr_1.15fr] lg:gap-24">
          <div className="max-w-[410px]">
            <div className="mb-5 inline-flex items-center gap-2 text-[10px] font-bold tracking-[1.3px] text-[#655bd0]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8a7bea]" />
              SIMPLE BY DESIGN
            </div>

            <h2 className="font-heading text-4xl font-extrabold leading-tight tracking-[-2px] sm:text-5xl">
              From nervous
              <br />
              to <span className="text-[#6156d9]">interview ready.</span>
            </h2>

            <p className="mt-5 text-sm leading-8 text-[#77768f]">
              Every great interview starts with preparation. We've made yours
              simple, practical and personal.
            </p>

            <a
              href="/signup"
              className="mt-7 inline-flex items-center gap-3 text-sm font-bold text-[#6156d9] hover:gap-5"
            >
              Start your first session
              <Icon name="arrow" size={18} />
            </a>
          </div>

          <div className="rounded-2xl border border-[#e9e8f6] bg-white px-5 py-3 shadow-sm sm:px-8">
            {steps.map((step, index) => (
              <div
                key={step.number}
                className={`flex gap-5 py-7 ${
                  index !== 2 ? "border-b border-[#efeff6]" : ""
                }`}
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#efedff] text-xs font-extrabold text-[#6156d9]">
                  {step.number}
                </div>

                <div className="flex-1">
                  <h3 className="font-heading text-[15px] font-bold">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-xs leading-7 text-[#838199]">
                    {step.description}
                  </p>
                </div>

                <span className="pt-2 text-[#9d94e7]">
                  <Icon name="arrow" size={17} />
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* STAR FEEDBACK */}
      <section id="feedback" className="bg-white px-6 py-24 lg:px-10">
        <div className="mx-auto grid max-w-[1200px] items-center gap-14 lg:grid-cols-2 lg:gap-24">
          <div className="max-w-[480px]">
            <div className="mb-5 inline-flex items-center gap-2 text-[10px] font-bold tracking-[1.3px] text-[#655bd0]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8a7bea]" />
              FEEDBACK THAT MATTERS
            </div>

            <h2 className="font-heading text-4xl font-extrabold leading-tight tracking-[-2px] sm:text-5xl">
              Know what you did well.
              <br />
              <span className="text-[#6156d9]">Know what to improve.</span>
            </h2>

            <p className="mt-5 text-sm leading-8 text-[#77768f]">
              Every session ends with meaningful feedback. Understand how you
              communicate, where your answers fall short and how to make your
              next response stronger.
            </p>

            <ul className="my-7 space-y-4">
              {[
                "Clear STAR breakdown",
                "Personalized improvement insights",
                "Strengths and areas to develop",
                "Actionable recommendations",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 text-[13px] text-[#555570]"
                >
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-[#eeedff] text-[#6156d9]">
                    <Icon name="check" size={13} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>

            <a
              href="/signup"
              className="inline-flex min-h-[49px] items-center gap-3 rounded-lg bg-[#dfff70] px-5 text-[13px] font-extrabold text-[#11143f] transition hover:-translate-y-1 hover:bg-[#c9f34f]"
            >
              Experience Intervue <Icon name="arrow" size={17} />
            </a>
          </div>

          {/* SCORECARD */}
          <div className="rounded-2xl border border-[#e9e8f4] bg-[#fafaff] p-6 shadow-[0_20px_60px_rgba(35,30,100,0.07)] sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[9px] font-bold tracking-[1.3px] text-[#8c89a5]">
                  SESSION REPORT
                </p>
                <h3 className="mt-2 font-heading text-lg font-bold">
                  Interview performance
                </h3>
              </div>
              <span className="rounded-md bg-[#e3f6e9] px-3 py-2 text-[8px] font-extrabold text-[#389b65]">
                COMPLETED
              </span>
            </div>

            <div className="my-8 flex items-center gap-6">
              <div
                className="grid h-28 w-28 shrink-0 place-items-center rounded-full"
                style={{
                  background:
                    "conic-gradient(#7164dc 0% 85%, #e8e6f6 85% 100%)",
                }}
              >
                <div className="flex h-[91px] w-[91px] flex-col items-center justify-center rounded-full bg-[#fafaff]">
                  <strong className="font-heading text-3xl">85</strong>
                  <span className="mt-1 text-[8px] font-bold text-[#9694a9]">
                    OUT OF 100
                  </span>
                </div>
              </div>

              <div>
                <p className="text-[10px] text-[#8c8aa0]">
                  Overall performance
                </p>
                <h4 className="mt-1 text-sm font-bold">Great progress!</h4>
                <p className="mt-2 text-[10px] leading-6 text-[#8b899f]">
                  You're building strong interview habits. Keep working on
                  answer structure.
                </p>
              </div>
            </div>

            <div className="mb-6 h-px bg-[#e9e8f1]" />

            <h4 className="mb-6 text-[9px] font-bold tracking-widest text-[#85839d]">
              STAR FRAMEWORK ANALYSIS
            </h4>

            {[
              ["Situation", 90],
              ["Task", 85],
              ["Action", 92],
              ["Result", 72],
            ].map(([name, score]) => (
              <div key={name} className="mb-5">
                <div className="mb-2 flex justify-between text-[11px]">
                  <span>{name}</span>
                  <strong className="text-[#6156d9]">{score}%</strong>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#e8e6f6]">
                  <div
                    className="h-full rounded-full bg-[#7164dc]"
                    style={{ width: `${score}%` }}
                  />
                </div>
              </div>
            ))}

            <div className="mt-7 flex gap-3 rounded-xl bg-[#f0efff] p-4">
              <span className="text-lg text-[#6156d9]">✳</span>
              <div>
                <h4 className="text-[11px] font-bold">Your next improvement</h4>
                <p className="mt-1 text-[10px] leading-6 text-[#76748e]">
                  Strengthen your Result section by including measurable
                  outcomes and specific achievements.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DEMO / CTA */}
      <section id="about" className="bg-white px-6 pb-24 lg:px-10">
        <div className="relative mx-auto flex max-w-[1200px] flex-col justify-between gap-12 overflow-hidden rounded-2xl border border-[#e6e3ff] bg-[#f0f0ff] px-7 py-14 sm:px-12 lg:flex-row lg:items-center lg:px-16 lg:py-16">
          <div className="pointer-events-none absolute -right-20 -top-40 h-[400px] w-[400px] rounded-full bg-[#d9d2ff] opacity-60 blur-[100px]" />

          <div className="relative z-10 max-w-[500px]">
            <div className="mb-5 inline-flex items-center gap-2 text-[10px] font-bold tracking-[1.3px] text-[#655bd0]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8a7bea]" />
              SEE IT IN ACTION
            </div>

            <h2 className="font-heading text-4xl font-extrabold leading-tight tracking-[-2px] sm:text-5xl">
              Your next interview
              <br />
              starts <span className="text-[#6156d9]">here.</span>
            </h2>

            <p className="mt-5 max-w-[390px] text-sm leading-7 text-[#77768f]">
              See how Intervue transforms interview preparation into real
              speaking practice.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-5">
              <a
                href="/signup"
                className="inline-flex min-h-[49px] items-center gap-3 rounded-lg bg-[#dfff70] px-5 text-[13px] font-extrabold transition hover:-translate-y-1 hover:bg-[#c9f34f]"
              >
                Get started for free <Icon name="arrow" size={17} />
              </a>

              <button
                onClick={openVideo}
                className="flex items-center gap-2 text-xs font-bold"
              >
                <Icon name="play" size={17} />
                Watch product demo
              </button>
            </div>
          </div>

          <button
            onClick={openVideo}
            aria-label="Watch Intervue demo"
            className="group relative z-10 mx-auto flex h-[205px] w-full max-w-[310px] rotate-2 flex-col justify-between rounded-2xl bg-[#18172e] p-7 text-left text-white shadow-2xl transition hover:rotate-0 lg:mx-0"
          >
            <span className="font-heading text-3xl font-extrabold text-[#a89cff]">
              i.
            </span>
            <div>
              <p className="text-[9px] tracking-widest text-[#aaa8c5]">
                YOUR INTERVIEW JOURNEY
              </p>
              <h3 className="mt-2 font-heading text-base font-bold">
                Start with confidence.
              </h3>
              <p className="mt-2 text-[10px] text-[#aaa8c5]">
                Grow with every conversation.
              </p>
            </div>
            <span className="absolute right-6 top-6 grid h-12 w-12 place-items-center rounded-full bg-[#dfff70] text-[#11143f] transition group-hover:scale-110">
              <Icon name="play" size={20} />
            </span>
          </button>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-[#fafaff] px-6 py-24 lg:px-10">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 text-[10px] font-bold tracking-[1.3px] text-[#655bd0]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8a7bea]" />
              GOT QUESTIONS?
            </div>

            <h2 className="font-heading text-4xl font-extrabold leading-tight tracking-[-2px] sm:text-5xl">
              A few things
              <br />
              you might be
              <br />
              <span className="text-[#6156d9]">wondering.</span>
            </h2>
          </div>

          <div className="border-t border-[#e6e5f1]">
            {faqs.map((faq, index) => (
              <div key={faq.question} className="border-b border-[#e6e5f1]">
                <button
                  onClick={() =>
                    setActiveFaq(activeFaq === index ? null : index)
                  }
                  className="flex w-full items-center justify-between gap-5 py-6 text-left"
                  aria-expanded={activeFaq === index}
                >
                  <span className="font-heading text-sm font-bold">
                    {faq.question}
                  </span>
                  <span
                    className={`text-2xl font-normal text-[#6156d9] transition-transform ${
                      activeFaq === index ? "rotate-45" : ""
                    }`}
                  >
                    +
                  </span>
                </button>

                {activeFaq === index && (
                  <p className="max-w-[550px] pb-6 text-xs leading-7 text-[#7c7b94]">
                    {faq.answer}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#17162f] px-6 pt-16 text-white lg:px-10">
        <div className="mx-auto max-w-[1200px]">
          <div className="flex flex-col justify-between gap-12 pb-14 lg:flex-row">
            <div>
              <a href="#" className="flex items-center gap-2.5">
                <span className="relative flex h-7 w-7 -skew-x-12 items-center">
                  <span className="h-6 w-2 bg-white" />
                  <span className="ml-1 mt-1 h-4 w-2 bg-[#a89cff]" />
                </span>
                <span className="font-heading text-[22px] font-extrabold tracking-[-1.2px]">
                  intervue<span className="text-[#a89cff]">.</span>
                </span>
              </a>

              <p className="mt-5 text-xs leading-7 text-[#aaa8c5]">
                Practice out loud.
                <br />
                Show up with confidence.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 sm:gap-20">
              {[
                {
                  title: "Product",
                  links: [
                    ["Features", "#features"],
                    ["How it works", "#how-it-works"],
                    ["Feedback", "#feedback"],
                  ],
                },
                {
                  title: "Explore",
                  links: [
                    ["About Intervue", "#about"],
                    ["FAQs", "#faq"],
                    ["Get started", "/signup"],
                  ],
                },
                {
                  title: "Account",
                  links: [
                    ["Sign in", "/login"],
                    ["Create account", "/signup"],
                  ],
                },
              ].map((group) => (
                <div key={group.title} className="flex flex-col gap-4">
                  <h4 className="text-xs font-bold">{group.title}</h4>
                  {group.links.map(([label, href]) => (
                    <a
                      key={label}
                      href={href}
                      className="text-[11px] text-[#aaa8c5] transition hover:text-white"
                    >
                      {label}
                    </a>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-[#33314b] py-6 text-[10px] text-[#9694b0] sm:flex-row sm:items-center sm:justify-between">
            <span>
              © {new Date().getFullYear()} Intervue. All rights reserved.
            </span>
            <span>Made for your next big opportunity.</span>
          </div>
        </div>
      </footer>

      {/* VIDEO MODAL */}
      {videoOpen && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-[#0c0b20]/85 p-4 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setVideoOpen(false);
            }
          }}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="video-title"
            className="w-full max-w-[850px] overflow-hidden rounded-2xl bg-[#17162f] text-white shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-5 sm:px-7">
              <div>
                <p className="text-[9px] font-bold tracking-widest text-[#a79bf9]">
                  INTERVUE
                </p>
                <h3
                  id="video-title"
                  className="mt-1 font-heading text-lg font-bold"
                >
                  See Intervue in action
                </h3>
              </div>

              <button
                onClick={() => setVideoOpen(false)}
                aria-label="Close video"
                className="grid h-10 w-10 place-items-center rounded-lg bg-[#302e4a] text-white transition hover:bg-[#6156d9]"
              >
                <Icon name="close" />
              </button>
            </div>

            <div className="relative aspect-video bg-[#090912]">
              {video ? (
                video.type === "iframe" ? (
                  <iframe
                    src={video.src}
                    title="Intervue product demonstration"
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                    className="absolute inset-0 h-full w-full border-0"
                  />
                ) : (
                  <video
                    src={video.src}
                    controls
                    autoPlay
                    playsInline
                    className="absolute inset-0 h-full w-full object-contain"
                  />
                )
              ) : (
                <div className="flex h-full flex-col items-center justify-center px-5 text-center">
                  <span className="mb-5 grid h-16 w-16 place-items-center rounded-full bg-[#dfff70] text-[#11143f]">
                    <Icon name="play" size={25} />
                  </span>
                  <h3 className="font-heading text-xl font-bold">
                    Your Intervue demo goes here.
                  </h3>
                  <p className="mt-3 max-w-sm text-xs leading-6 text-[#aaa8c5]">
                    Add your YouTube, Vimeo or MP4 demo video URL to enable
                    playback.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
