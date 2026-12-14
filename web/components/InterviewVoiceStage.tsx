"use client";

import { useState } from "react";

export interface InterviewVoiceStageProps {
  targetRole: string;
  questionIndex: number;
  totalQuestions: number;
  questionText: string;
  isSpeaking: boolean;
  isListening: boolean;
  isThinking?: boolean;
  transcript: string;
  interimTranscript: string;
  voiceSupported: boolean;
  micError: string | null;
  submitting: boolean;
  onChangeTranscript: (value: string) => void;
  onReplayQuestion: () => void;
  onToggleMic: () => void;
  onSubmitAnswer: () => void;
}

export function InterviewVoiceStage({
  targetRole,
  questionIndex,
  totalQuestions,
  questionText,
  isSpeaking,
  isListening,
  isThinking = false,
  transcript,
  interimTranscript,
  voiceSupported,
  micError,
  submitting,
  onChangeTranscript,
  onReplayQuestion,
  onToggleMic,
  onSubmitAnswer,
}: InterviewVoiceStageProps) {
  const [editMode, setEditMode] = useState(false);

  const combinedAnswer = [transcript, interimTranscript]
    .filter(Boolean)
    .join(" ")
    .trim();

  const statusLabel = isThinking
    ? "Interviewer thinking..."
    : isSpeaking
      ? "Interviewer speaking..."
      : isListening
        ? "Listening to your answer..."
        : "Mic paused";

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>{targetRole}</span>
          <span>
            Question {questionIndex} of {totalQuestions}
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-purple-600 transition-all duration-300"
            style={{ width: `${(questionIndex / totalQuestions) * 100}%` }}
          />
        </div>
      </div>

      <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isThinking
                  ? "animate-pulse bg-amber-500"
                  : isSpeaking
                    ? "animate-pulse bg-purple-600"
                    : isListening
                      ? "animate-pulse bg-emerald-500"
                      : "bg-slate-300"
              }`}
            />
            <span className="text-xs font-semibold text-slate-700">
              {statusLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={onReplayQuestion}
            className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Replay question
          </button>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-purple-600">
            Question {questionIndex}
          </p>
          <h1 className="text-lg font-bold leading-snug text-slate-900 sm:text-xl">
            {questionText}
          </h1>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Live transcript
            </span>
            <button
              type="button"
              onClick={() => setEditMode((prev) => !prev)}
              className="cursor-pointer text-xs font-semibold text-purple-600 hover:text-purple-700"
            >
              {editMode ? "Done editing" : "Type or edit text"}
            </button>
          </div>

          {editMode || !voiceSupported ? (
            <textarea
              rows={5}
              value={transcript}
              onChange={(e) => onChangeTranscript(e.target.value)}
              placeholder="Speak your answer or type here..."
              className="w-full rounded-xl border border-slate-300 p-3.5 text-sm leading-relaxed text-slate-900 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/15 focus:outline-none"
            />
          ) : (
            <div className="min-h-36 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-800">
              {combinedAnswer ? (
                <p>
                  <span>{transcript}</span>
                  {interimTranscript && (
                    <span className="text-slate-400"> {interimTranscript}</span>
                  )}
                </p>
              ) : (
                <p className="text-slate-400">
                  {isThinking
                    ? "Processing your response and preparing the next prompt..."
                    : isSpeaking
                      ? "Wait for the question to finish, or click the mic button to answer immediately..."
                      : "Start speaking—your words appear here in real time without storing audio files."}
                </p>
              )}
            </div>
          )}

          {micError && (
            <p className="text-xs font-medium text-rose-600">{micError}</p>
          )}
        </div>

        <div className="flex flex-col-reverse justify-between gap-3 pt-2 sm:flex-row sm:items-center">
          {voiceSupported ? (
            <button
              type="button"
              onClick={onToggleMic}
              className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                isListening
                  ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                  : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isListening ? "bg-rose-600" : "bg-slate-400"
                }`}
              />
              {isListening ? "Pause microphone" : "Start speaking"}
            </button>
          ) : (
            <span className="text-xs text-slate-500">
              Browser speech recognition unavailable—using text mode.
            </span>
          )}

          <button
            type="button"
            disabled={!combinedAnswer || submitting || isThinking}
            onClick={onSubmitAnswer}
            className="cursor-pointer rounded-xl bg-purple-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isThinking
              ? "Sending answer..."
              : submitting
                ? "Evaluating session..."
                : questionIndex === totalQuestions
                  ? "Finish & view feedback"
                  : "Submit answer & next"}
          </button>
        </div>
      </section>
    </div>
  );
}
