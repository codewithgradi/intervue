"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useVoiceInterview } from "@/hooks/useVoiceInterview";
import { useInterviewService } from "@/api/hooks/useInterviewSession";
import { InterviewVoiceStage } from "@/components/InterviewVoiceStage";
import { AudioCheckModal } from "@/components/AudioCheckModal";
import type {
  CompletedInterviewTurn,
  InterviewRoleLevel,
} from "@/api/services/interviewService";

export type CompletedTurnPayload = CompletedInterviewTurn;

interface InterviewRunnerProps {
  defaultRole?: string;
  defaultRoleLevel?: InterviewRoleLevel;
  onCompleteSession?: (payload: {
    sessionId?: string | null;
    target_role: string;
    role_level: InterviewRoleLevel;
    max_questions: number;
    question_count: number;
    started_at: string;
    completed_at: string;
    turns: CompletedTurnPayload[];
    reason?: "completed" | "terminated_fullscreen_exit" | "stopped";
  }) => Promise<number | string | void> | number | string | void;
}

type FailedQuestionAction =
  | {
      type: "start";
      role: string;
      roleLevel: InterviewRoleLevel;
      maxQuestions: number;
    }
  | {
      type: "turn";
      sessionId: string;
      answer: string;
      turnRecord: CompletedTurnPayload;
      nextTurns: CompletedTurnPayload[];
    }
  | null;

export function InterviewRunner({
  defaultRole = "Software Engineer",
  defaultRoleLevel = "junior",
  onCompleteSession,
}: InterviewRunnerProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const [audioPassed, setAudioPassed] = useState(false);
  const [started, setStarted] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [targetRole, setTargetRole] = useState(defaultRole);
  const [roleLevel, setRoleLevel] =
    useState<InterviewRoleLevel>(defaultRoleLevel);
  const [maxQuestions, setMaxQuestions] = useState(8);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(8);
  const [currentQuestionText, setCurrentQuestionText] = useState("");
  const [recordedTurns, setRecordedTurns] = useState<CompletedTurnPayload[]>(
    [],
  );
  const [submitting, setSubmitting] = useState(false);

  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [questionError, setQuestionError] = useState<string | null>(null);
  const [failedAction, setFailedAction] = useState<FailedQuestionAction>(null);

  const [fsWarningOpen, setFsWarningOpen] = useState(false);
  const [terminated, setTerminated] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [completedInterviewId, setCompletedInterviewId] = useState<
    string | number | null
  >(null);

  const sessionStartedAtRef = useRef<string>("");
  const questionAskedAtRef = useRef<string>("");
  const isIntentionalExitRef = useRef<boolean>(false);
  const hasEndedRef = useRef<boolean>(false);

  const isSessionLocked = completed || terminated;

  const {
    start,
    turn,
    end,
    session,
    loading: serviceLoading,
    error: serviceError,
  } = useInterviewService();

  const sessionId = activeSessionId ?? session?.sessionId ?? null;
  const sessionError = serviceError?.message ?? null;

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
    cancelSpeech,
    resetTranscript,
  } = useVoiceInterview();

  const buildEndPayload = useCallback(
    (
      reason: "completed" | "terminated_fullscreen_exit" | "stopped",
      turnsSnapshot: CompletedTurnPayload[],
    ) => {
      const completedAt = new Date().toISOString();
      return {
        target_role: targetRole.trim() || defaultRole,
        role_level: roleLevel,
        max_questions: totalQuestions,
        question_count: turnsSnapshot.length,
        started_at: sessionStartedAtRef.current || completedAt,
        completed_at: completedAt,
        turns: turnsSnapshot,
        reason,
      };
    },
    [targetRole, defaultRole, roleLevel, totalQuestions],
  );

  const turnsRef = useRef<CompletedTurnPayload[]>([]);
  turnsRef.current = recordedTurns;

  const sessionIdRef = useRef<string | null>(null);
  sessionIdRef.current = sessionId;

  const enterFullscreen = useCallback(async () => {
    try {
      if (
        typeof document !== "undefined" &&
        !document.fullscreenElement &&
        containerRef.current?.requestFullscreen
      ) {
        isIntentionalExitRef.current = false;
        await containerRef.current.requestFullscreen();
        setFsWarningOpen(false);
      }
    } catch {
      // Browser may block fullscreen if not directly inside a user gesture
    }
  }, []);

  const exitFullscreenSafely = useCallback(async () => {
    isIntentionalExitRef.current = true;
    try {
      if (typeof document !== "undefined" && document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen exit errors
    } finally {
      setTimeout(() => {
        isIntentionalExitRef.current = false;
      }, 200);
    }
  }, []);

  useEffect(() => {
    if (!isSessionLocked) return;

    window.history.pushState(null, "", window.location.href);

    const handlePopState = () => {
      window.history.pushState(null, "", window.location.href);
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [isSessionLocked]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (isIntentionalExitRef.current || isSessionLocked) return;

      if (!document.fullscreenElement) {
        if (started && !hasEndedRef.current) {
          hasEndedRef.current = true;
          stopListening();
          cancelSpeech();
          setLoadingQuestion(false);
          setQuestionError(null);
          setFailedAction(null);
          setTerminated(true);
          setStarted(false);
          setFsWarningOpen(false);

          const activeSid = sessionIdRef.current;
          if (activeSid) {
            void end(
              buildEndPayload("terminated_fullscreen_exit", turnsRef.current),
              activeSid,
            );
          }
        } else if (!hasEndedRef.current && audioPassed) {
          setFsWarningOpen(true);
        }
      } else {
        setFsWarningOpen(false);
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [
    isSessionLocked,
    started,
    audioPassed,
    stopListening,
    cancelSpeech,
    end,
    buildEndPayload,
  ]);

  const finalizeCompletedSession = useCallback(
    async (
      currentSid: string | null,
      turnsSnapshot: CompletedTurnPayload[],
      backendInterviewId?: number | string,
    ) => {
      if (hasEndedRef.current && completed) return;
      hasEndedRef.current = true;

      stopListening();
      cancelSpeech();
      setLoadingQuestion(false);
      setQuestionError(null);
      setFailedAction(null);
      setFsWarningOpen(false);
      setStarted(false);
      setCompleted(true);
      setSubmitting(true);

      try {
        const endBody = buildEndPayload("completed", turnsSnapshot);
        const customId = await onCompleteSession?.({
          ...endBody,
          sessionId: currentSid,
        });
        const resolvedId = customId ?? backendInterviewId ?? currentSid ?? 1;

        setCompletedInterviewId(resolvedId);
        await exitFullscreenSafely();
        router.replace(`/interview/${resolvedId}/feedback`);
      } finally {
        setSubmitting(false);
      }
    },
    [
      completed,
      stopListening,
      cancelSpeech,
      buildEndPayload,
      onCompleteSession,
      exitFullscreenSafely,
      router,
    ],
  );

  const fetchInitialQuestion = useCallback(
    async (role: string, level: InterviewRoleLevel, count: number) => {
      setQuestionError(null);
      setFailedAction(null);
      setLoadingQuestion(true);

      try {
        const data = await start({
          role,
          roleLevel: level,
          maxQuestions: count,
        });

        if (!data) {
          throw new Error(
            serviceError?.message ||
              "Could not retrieve the initial question from the server.",
          );
        }

        const nextQuestion = data.questionText?.trim();
        if (!nextQuestion) {
          throw new Error("Backend did not return a question.");
        }

        const askedIso = new Date().toISOString();
        setActiveSessionId(data.sessionId ?? null);
        setTotalQuestions(data.maxQuestions || count);
        setCurrentIndex(0);
        setCurrentQuestionText(nextQuestion);
        questionAskedAtRef.current = askedIso;
        setStarted(true);
        setLoadingQuestion(false);
        speakQuestion(nextQuestion, true);
      } catch (err) {
        setLoadingQuestion(false);
        setQuestionError(
          err instanceof Error
            ? err.message
            : "Could not retrieve the initial question from the server.",
        );
        setFailedAction({
          type: "start",
          role,
          roleLevel: level,
          maxQuestions: count,
        });
      }
    },
    [start, serviceError?.message, speakQuestion],
  );

  const fetchNextTurnFromBackend = useCallback(
    async (action: Extract<FailedQuestionAction, { type: "turn" }>) => {
      setQuestionError(null);
      setFailedAction(null);
      setLoadingQuestion(true);

      try {
        const turnRes = await turn(action.sessionId, {
          transcript: action.answer,
        });

        if (!turnRes) {
          throw new Error(
            serviceError?.message ||
              "Could not retrieve the next question from the server.",
          );
        }

        setRecordedTurns(action.nextTurns);
        setLoadingQuestion(false);

        if (turnRes.completed) {
          await finalizeCompletedSession(
            action.sessionId,
            action.nextTurns,
            turnRes.interviewId,
          );
          return;
        }

        const nextQuestion = turnRes.questionText?.trim();
        if (!nextQuestion) {
          throw new Error("Backend did not return the next question.");
        }

        const nextIdx =
          typeof turnRes.questionIndex === "number" && turnRes.questionIndex > 0
            ? turnRes.questionIndex - 1
            : currentIndex + 1;

        if (typeof turnRes.maxQuestions === "number") {
          setTotalQuestions(turnRes.maxQuestions);
        }

        setCurrentIndex(nextIdx);
        setCurrentQuestionText(nextQuestion);
        questionAskedAtRef.current = new Date().toISOString();
        speakQuestion(nextQuestion, true);
      } catch (err) {
        setLoadingQuestion(false);
        setQuestionError(
          err instanceof Error
            ? err.message
            : "Could not retrieve the next question from the server.",
        );
        setFailedAction(action);
      }
    },
    [
      turn,
      serviceError?.message,
      finalizeCompletedSession,
      currentIndex,
      speakQuestion,
    ],
  );

  const handleRetryQuestion = async () => {
    if (!failedAction) return;
    if (failedAction.type === "start") {
      await fetchInitialQuestion(
        failedAction.role,
        failedAction.roleLevel,
        failedAction.maxQuestions,
      );
    } else if (failedAction.type === "turn") {
      await fetchNextTurnFromBackend(failedAction);
    }
  };

  const handleAudioCheckProceed = async () => {
    setAudioPassed(true);
    await enterFullscreen();
  };

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedRole = targetRole.trim();
    if (!cleanedRole || isSessionLocked) return;

    await enterFullscreen();
    hasEndedRef.current = false;
    setActiveSessionId(null);
    setTerminated(false);
    setCompleted(false);
    setCompletedInterviewId(null);
    setFsWarningOpen(false);
    setRecordedTurns([]);
    setCurrentIndex(0);
    setTotalQuestions(maxQuestions);
    setCurrentQuestionText("");
    resetTranscript();

    const nowIso = new Date().toISOString();
    sessionStartedAtRef.current = nowIso;
    questionAskedAtRef.current = nowIso;

    await fetchInitialQuestion(cleanedRole, roleLevel, maxQuestions);
  };

  const handleStartNewInterview = async () => {
    stopListening();
    cancelSpeech();
    resetTranscript();
    hasEndedRef.current = false;
    sessionStartedAtRef.current = "";
    setActiveSessionId(null);
    setRecordedTurns([]);
    setCurrentIndex(0);
    setTotalQuestions(maxQuestions);
    setCurrentQuestionText("");
    setLoadingQuestion(false);
    setQuestionError(null);
    setFailedAction(null);
    setTerminated(false);
    setCompleted(false);
    setCompletedInterviewId(null);
    setFsWarningOpen(false);
    setStarted(false);
    setAudioPassed(false);
    await enterFullscreen();
  };

  const handleSubmitTurn = async () => {
    const finalAnswer = [transcript, interimTranscript]
      .filter(Boolean)
      .join(" ")
      .trim();
    if (
      !finalAnswer ||
      submitting ||
      loadingQuestion ||
      isSessionLocked ||
      serviceLoading
    ) {
      return;
    }

    if (!sessionId) {
      setQuestionError(
        "Missing active session ID. Please start a new session.",
      );
      setFailedAction(null);
      return;
    }

    stopListening();
    cancelSpeech();

    const nowIso = new Date().toISOString();
    const completedTurn: CompletedTurnPayload = {
      question_index: currentIndex + 1,
      question_text: currentQuestionText,
      user_answer: finalAnswer,
      asked_at: questionAskedAtRef.current || nowIso,
      answered_at: nowIso,
    };

    const nextTurns = [...recordedTurns, completedTurn];
    resetTranscript();

    await fetchNextTurnFromBackend({
      type: "turn",
      sessionId,
      answer: finalAnswer,
      turnRecord: completedTurn,
      nextTurns,
    });
  };

  const handleLeaveSession = async () => {
    if (submitting) return;
    setSubmitting(true);
    stopListening();
    cancelSpeech();

    try {
      if (!hasEndedRef.current && sessionId) {
        hasEndedRef.current = true;
        await end(
          buildEndPayload("terminated_fullscreen_exit", turnsRef.current),
          sessionId,
        );
      }
    } catch {
      // Proceed even if end request fails
    } finally {
      setSubmitting(false);
      await exitFullscreenSafely();
      router.replace("/dashboard");
    }
  };

  const handleGoToFeedback = async () => {
    await exitFullscreenSafely();
    const targetId = completedInterviewId ?? sessionId ?? 1;
    router.replace(`/interview/${targetId}/feedback`);
  };

  const isSessionExpiredError =
    Boolean(questionError) &&
    questionError?.toLowerCase().includes("session expired");

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-40 grid h-screen w-screen place-items-center overflow-y-auto bg-zinc-50 p-4 sm:p-6"
    >
      <AudioCheckModal
        isOpen={!audioPassed && !isSessionLocked}
        onProceed={handleAudioCheckProceed}
      />

      {loadingQuestion && !isSessionLocked && (
        <div className="fixed inset-0 z-[60] grid h-screen w-screen place-items-center bg-zinc-950/60 p-4 backdrop-blur-[2px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-live="polite"
            className="w-full max-w-[380px] rounded-xl border border-zinc-200 bg-white p-6 text-center shadow-xl"
          >
            <div className="mx-auto mb-3.5 h-7 w-7 animate-spin rounded-full border-2 border-purple-600 border-t-transparent" />
            <h2 className="text-sm font-semibold text-zinc-900">
              Retrieving question...
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Waiting for the interviewer to generate your question.
            </p>
          </div>
        </div>
      )}

      {!loadingQuestion && questionError && !isSessionLocked && (
        <div className="fixed inset-0 z-[60] grid h-screen w-screen place-items-center bg-zinc-950/60 p-4 backdrop-blur-[2px]">
          <div
            role="alertdialog"
            aria-modal="true"
            className="w-full max-w-[420px] rounded-xl border border-zinc-200 bg-white shadow-xl"
          >
            <div className="border-b border-zinc-200 px-5 py-3.5">
              <span className="text-sm font-semibold tracking-tight text-rose-700">
                Could not retrieve question
              </span>
            </div>
            <div className="space-y-2 p-5">
              <p className="text-xs leading-relaxed text-zinc-600">
                We could not load the interview question from the server. Check
                your connection or session and try again.
              </p>
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {questionError}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-zinc-200 bg-zinc-50/60 px-5 py-3">
              <button
                type="button"
                onClick={() => {
                  setQuestionError(null);
                  setFailedAction(null);
                }}
                className="cursor-pointer rounded-md border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Dismiss
              </button>
              {isSessionExpiredError && (
                <button
                  type="button"
                  onClick={() => {
                    void exitFullscreenSafely();
                    router.replace("/login");
                  }}
                  className="cursor-pointer rounded-md border border-purple-200 bg-purple-50 px-3.5 py-1.5 text-xs font-medium text-purple-700 hover:bg-purple-100"
                >
                  Go to Login
                </button>
              )}
              {failedAction && (
                <button
                  type="button"
                  onClick={handleRetryQuestion}
                  className="cursor-pointer rounded-md bg-purple-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-purple-700"
                >
                  Retry
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {fsWarningOpen &&
        !isSessionLocked &&
        !loadingQuestion &&
        !questionError && (
          <div className="fixed inset-0 z-[60] grid h-screen w-screen place-items-center bg-zinc-950/60 p-4 backdrop-blur-[2px]">
            <div
              role="alertdialog"
              aria-modal="true"
              className="w-full max-w-[420px] rounded-lg border border-zinc-200 bg-white shadow-xl"
            >
              <div className="border-b border-zinc-200 px-5 py-3.5">
                <span className="text-sm font-semibold tracking-tight text-zinc-900">
                  Fullscreen Required
                </span>
              </div>
              <div className="p-5">
                <p className="text-xs leading-relaxed text-zinc-600">
                  This interview environment must remain in fullscreen mode.
                  Exiting fullscreen during an active session will immediately
                  terminate your interview.
                </p>
              </div>
              <div className="flex justify-end border-t border-zinc-200 bg-zinc-50/60 px-5 py-3">
                <button
                  type="button"
                  onClick={enterFullscreen}
                  className="rounded-md bg-violet-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-violet-800"
                >
                  Return to Fullscreen
                </button>
              </div>
            </div>
          </div>
        )}

      {completed ? (
        <div className="w-full max-w-[440px] rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold tracking-wider text-purple-600 uppercase">
            Session complete
          </p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">
            Interview finished
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Your responses for{" "}
            <span className="font-semibold">{targetRole}</span> (
            <span className="capitalize">{roleLevel}</span>) have been saved.
            This session is closed and cannot be revisited or resumed.
          </p>
          <div className="mt-6 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={handleGoToFeedback}
              className="cursor-pointer rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-purple-700 disabled:opacity-50"
            >
              {submitting ? "Opening feedback..." : "View feedback"}
            </button>
          </div>
        </div>
      ) : terminated ? (
        <div className="w-full max-w-[420px] rounded-lg border border-zinc-200 bg-white shadow-sm">
          <div className="border-b border-zinc-200 px-5 py-3.5">
            <span className="text-sm font-semibold tracking-tight text-red-700">
              Interview Terminated
            </span>
          </div>
          <div className="p-5">
            <p className="text-xs leading-relaxed text-zinc-600">
              You exited fullscreen mode during an active interview session. For
              assessment integrity, this session has been terminated immediately
              and cannot be resumed.
            </p>
          </div>
          <div className="flex items-center justify-end gap-2 border-t border-zinc-200 bg-zinc-50/60 px-5 py-3">
            <button
              type="button"
              disabled={submitting || serviceLoading}
              onClick={handleLeaveSession}
              className="cursor-pointer rounded-md border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
            >
              {submitting || serviceLoading ? "Ending..." : "Leave Session"}
            </button>
            <button
              type="button"
              disabled={submitting || serviceLoading}
              onClick={handleStartNewInterview}
              className="cursor-pointer rounded-md bg-violet-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-violet-800 disabled:opacity-40"
            >
              Start New Interview
            </button>
          </div>
        </div>
      ) : !started ? (
        <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Voice mock interview
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            The interviewer will read each question aloud and transcribe your
            spoken response in real time. No audio files are stored.
          </p>

          {sessionError && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {sessionError}
            </div>
          )}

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

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="role-level"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Experience level
                </label>
                <select
                  id="role-level"
                  value={roleLevel}
                  onChange={(e) =>
                    setRoleLevel(e.target.value as InterviewRoleLevel)
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
                >
                  <option value="junior">Junior (Default)</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="senior">Senior</option>
                </select>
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
            </div>

            <button
              type="submit"
              disabled={!audioPassed || serviceLoading || loadingQuestion}
              className="w-full cursor-pointer rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {serviceLoading || loadingQuestion
                ? "Starting session..."
                : "Start voice interview"}
            </button>
          </form>
        </div>
      ) : (
        <div className="flex w-full max-w-4xl items-center justify-center">
          <InterviewVoiceStage
            targetRole={targetRole}
            questionIndex={currentIndex + 1}
            totalQuestions={totalQuestions}
            questionText={currentQuestionText}
            isSpeaking={isSpeaking}
            isListening={isListening}
            isThinking={serviceLoading || loadingQuestion}
            transcript={transcript}
            interimTranscript={interimTranscript}
            voiceSupported={voiceSupported}
            micError={micError || sessionError}
            submitting={submitting || serviceLoading}
            onChangeTranscript={setTranscript}
            onReplayQuestion={() => speakQuestion(currentQuestionText, true)}
            onToggleMic={() =>
              isListening ? stopListening() : startListening()
            }
            onSubmitAnswer={handleSubmitTurn}
          />
        </div>
      )}
    </div>
  );
}
