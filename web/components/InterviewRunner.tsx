"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useVoiceInterview } from "@/hooks/useVoiceInterview";
import { InterviewVoiceStage } from "@/components/InterviewVoiceStage";

export interface CompletedTurnPayload {
  question_index: number;
  question_text: string;
  user_answer: string;
  asked_at: string;
  answered_at: string;
}

interface InterviewRunnerProps {
  defaultRole?: string;
  questionsPool?: string[];
  onCompleteSession?: (payload: {
    target_role: string;
    max_questions: number;
    question_count: number;
    started_at: string;
    completed_at: string;
    turns: CompletedTurnPayload[];
  }) => Promise<number | string | void> | number | string | void;
}

const DEFAULT_EIGHT_QUESTIONS = [
  "Tell me about yourself and the type of engineering problems you enjoy solving most.",
  "Describe a technically complex system or feature you built from scratch.",
  "Tell me about a production bug or performance bottleneck you diagnosed under pressure.",
  "Describe a time you had to make a trade-off between speed of delivery and code quality.",
  "Walk me through a disagreement with a teammate or stakeholder and how you resolved it.",
  "Tell me about a time you received critical feedback and how you acted on it.",
  "Describe a situation where requirements changed midway through a project.",
  "What is one technical decision you made recently that you would approach differently today?",
];

export function InterviewRunner({
  defaultRole = "Software Engineer",
  questionsPool = DEFAULT_EIGHT_QUESTIONS,
  onCompleteSession,
}: InterviewRunnerProps) {
  const router = useRouter();
  const [started, setStarted] = useState(false);
  const [targetRole, setTargetRole] = useState(defaultRole);
  const [maxQuestions, setMaxQuestions] = useState(8);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [recordedTurns, setRecordedTurns] = useState<CompletedTurnPayload[]>(
    [],
  );
  const [submitting, setSubmitting] = useState(false);

  const sessionStartedAtRef = useRef<string>("");
  const questionAskedAtRef = useRef<string>("");

  const {
    isSpeaking,
    isListening,
    transcript,
    setTranscript,
    interimTranscript,
    voiceSupported,
    micError,
    speakQuestion,
    startListening,
    stopListening,
    resetTranscript,
  } = useVoiceInterview();

  const sessionQuestions = questionsPool.slice(0, maxQuestions);
  const activeQuestion = sessionQuestions[currentIndex];

  // Speak the question automatically whenever a new question becomes active
  useEffect(() => {
    if (!started || !activeQuestion) return;
    questionAskedAtRef.current = new Date().toISOString();
    resetTranscript();
    speakQuestion(activeQuestion, true);
  }, [started, currentIndex, activeQuestion, resetTranscript, speakQuestion]);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetRole.trim()) return;
    sessionStartedAtRef.current = new Date().toISOString();
    setRecordedTurns([]);
    setCurrentIndex(0);
    setStarted(true);
  };

  const handleSubmitTurn = async () => {
    const finalAnswer = [transcript, interimTranscript]
      .filter(Boolean)
      .join(" ")
      .trim();
    if (!finalAnswer || submitting) return;

    stopListening();

    const completedTurn: CompletedTurnPayload = {
      question_index: currentIndex + 1,
      question_text: activeQuestion,
      user_answer: finalAnswer,
      asked_at: questionAskedAtRef.current || new Date().toISOString(),
      answered_at: new Date().toISOString(),
    };

    const nextTurns = [...recordedTurns, completedTurn];
    setRecordedTurns(nextTurns);

    if (currentIndex + 1 < sessionQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setSubmitting(true);
      try {
        const interviewId = await onCompleteSession?.({
          target_role: targetRole.trim(),
          max_questions: sessionQuestions.length,
          question_count: nextTurns.length,
          started_at: sessionStartedAtRef.current,
          completed_at: new Date().toISOString(),
          turns: nextTurns,
        });
        router.push(`/interview/${interviewId ?? 1}/feedback`);
      } finally {
        setSubmitting(false);
      }
    }
  };

  if (!started) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Voice mock interview
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          The interviewer will read each question aloud and transcribe your
          spoken response in real time. No audio files are stored.
        </p>

        <form onSubmit={handleStart} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="target-role"
              className="block text-xs font-semibold text-slate-700"
            >
              Target role
            </label>
            <input
              id="target-role"
              type="text"
              required
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Backend Engineer"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="max-questions"
              className="block text-xs font-semibold text-slate-700"
            >
              Session length
            </label>
            <select
              id="max-questions"
              value={maxQuestions}
              onChange={(e) => setMaxQuestions(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
            >
              <option value={8}>8 questions (Full standard session)</option>
              <option value={5}>5 questions (Quick practice)</option>
              <option value={3}>3 questions (Warm-up)</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full cursor-pointer rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-purple-700"
          >
            Start voice interview
          </button>
        </form>
      </div>
    );
  }

  return (
    <InterviewVoiceStage
      targetRole={targetRole}
      questionIndex={currentIndex + 1}
      totalQuestions={sessionQuestions.length}
      questionText={activeQuestion}
      isSpeaking={isSpeaking}
      isListening={isListening}
      transcript={transcript}
      interimTranscript={interimTranscript}
      voiceSupported={voiceSupported}
      micError={micError}
      submitting={submitting}
      onChangeTranscript={setTranscript}
      onReplayQuestion={() => speakQuestion(activeQuestion, true)}
      onToggleMic={() => (isListening ? stopListening() : startListening())}
      onSubmitAnswer={handleSubmitTurn}
    />
  );
}
