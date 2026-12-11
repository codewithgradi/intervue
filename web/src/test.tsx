import React, { useEffect, useRef, useState } from "react";

const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:9000/api/interview";

interface TurnResponseData {
  sessionId?: string;
  completed: boolean;
  questionIndex?: number;
  maxQuestions?: number;
  questionText?: string;
  transcript?: string;
  totalQuestionsAnswered?: number;
  interviewId?: number | string;
  alreadySaved?: boolean;
}

interface ApiEnvelope {
  success?: boolean;
  error?: string;
  message?: string;
  data?: TurnResponseData;
}

interface ChatLogItem {
  id: string;
  sender: "ai" | "user";
  text: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

async function parseApiResponse(res: Response): Promise<ApiEnvelope> {
  const rawText = await res.text();
  if (!rawText) {
    return {
      success: res.ok,
      error: res.ok ? undefined : `HTTP ${res.status}`,
    };
  }
  try {
    return JSON.parse(rawText) as ApiEnvelope;
  } catch {
    return { success: false, error: rawText };
  }
}

export function InterviewSimulator() {
  const [userId, setUserId] = useState("1");
  const [role, setRole] = useState("Full-Stack Engineer");
  const [maxQuestions, setMaxQuestions] = useState(8);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<string>("");
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [draftAnswer, setDraftAnswer] = useState<string>("");
  const [statusText, setStatusText] = useState<string>("Idle");
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<ChatLogItem[]>([]);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalTranscriptRef = useRef<string>("");
  const speechSupported = Boolean(getSpeechRecognitionCtor());

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      recognitionRef.current?.stop();
    };
  }, []);

  function speakQuestion(text: string) {
    if (!text.trim() || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  }

  function appendLog(sender: "ai" | "user", text: string) {
    setLogs((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sender,
        text,
      },
    ]);
  }

  async function handleStartInterview(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    setIsCompleted(false);
    setDraftAnswer("");
    finalTranscriptRef.current = "";
    setLogs([]);
    setStatusText("Starting interview & generating Question 1...");

    try {
      const res = await fetch(`${API_BASE}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: userId.trim(),
          role: role.trim(),
          maxQuestions: Number(maxQuestions),
        }),
      });

      const json = await parseApiResponse(res);
      if (!res.ok || json.success === false || !json.data) {
        throw new Error(
          json.error || json.message || "Failed to start interview",
        );
      }

      const data = json.data;
      setSessionId(data.sessionId ?? null);
      setQuestionIndex(data.questionIndex ?? 1);
      setCurrentQuestion(data.questionText ?? "");

      if (data.questionText) {
        appendLog("ai", `Q${data.questionIndex ?? 1}: ${data.questionText}`);
        speakQuestion(data.questionText);
      }

      setStatusText("Speak your answer or type it below, then send");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
      setStatusText("Error");
    } finally {
      setIsLoading(false);
    }
  }

  function startListening() {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError(
        "Speech recognition is not supported in this browser. Type your answer below.",
      );
      return;
    }

    setError(null);
    window.speechSynthesis?.cancel();

    const recognition = new Ctor();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = true;
    finalTranscriptRef.current = draftAnswer ? `${draftAnswer.trim()} ` : "";

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (!result) continue;
        const piece = result[0]?.transcript ?? "";
        if (result.isFinal) {
          finalTranscriptRef.current += `${piece.trim()} `;
        } else {
          interim += piece;
        }
      }
      setDraftAnswer(`${finalTranscriptRef.current}${interim}`.trimStart());
    };

    recognition.onerror = (event) => {
      if (event.error !== "aborted") {
        setError(`Speech recognition error: ${event.error}`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
    setStatusText("Listening... speak your answer, then click Stop Listening");
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setIsListening(false);
    setStatusText("Review your transcript and click Send Answer");
  }

  async function handleSendTurn(e: React.FormEvent) {
    e.preventDefault();
    if (!sessionId) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }

    const transcript = draftAnswer.trim();
    if (!transcript) {
      setError("Please speak or type an answer before sending.");
      return;
    }

    setError(null);
    setIsLoading(true);
    setStatusText("Submitting answer & generating next question...");

    try {
      const res = await fetch(`${API_BASE}/${sessionId}/turn`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      });

      const json = await parseApiResponse(res);
      if (!res.ok || json.success === false || !json.data) {
        throw new Error(json.error || json.message || "Failed to submit turn");
      }

      const data = json.data;
      appendLog("user", data.transcript || transcript);
      setDraftAnswer("");
      finalTranscriptRef.current = "";

      if (data.completed) {
        window.speechSynthesis?.cancel();
        setIsCompleted(true);
        setCurrentQuestion("");
        setSessionId(null);
        setStatusText(
          `Interview completed & saved (ID: ${data.interviewId ?? "N/A"}, Questions: ${data.totalQuestionsAnswered ?? questionIndex})`,
        );
        return;
      }

      const nextIdx = data.questionIndex ?? questionIndex + 1;
      setQuestionIndex(nextIdx);
      setCurrentQuestion(data.questionText ?? "");

      if (data.questionText) {
        appendLog("ai", `Q${nextIdx}: ${data.questionText}`);
        speakQuestion(data.questionText);
      }

      setStatusText("Your turn — speak or type your answer");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process turn");
      setStatusText("Error");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleEndEarly() {
    if (!sessionId) return;
    window.speechSynthesis?.cancel();
    recognitionRef.current?.stop();
    setIsListening(false);
    setError(null);
    setIsLoading(true);
    setStatusText("Ending interview & saving answered turns...");

    try {
      const res = await fetch(`${API_BASE}/${sessionId}/end`, {
        method: "POST",
      });
      const json = await parseApiResponse(res);
      if (!res.ok || json.success === false || !json.data) {
        throw new Error(
          json.error || json.message || "Failed to end interview",
        );
      }

      const data = json.data;
      setIsCompleted(true);
      setCurrentQuestion("");
      setSessionId(null);
      setStatusText(
        `Interview ended early & saved (ID: ${data.interviewId ?? "N/A"}, Answered: ${data.totalQuestionsAnswered ?? 0})`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to end interview");
      setStatusText("Error");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div
      style={{ maxWidth: 680, margin: "2rem auto", fontFamily: "sans-serif" }}
    >
      <h2>AI Voice Interview Simulator</h2>
      <p>
        <strong>Status:</strong> {statusText}
      </p>

      {error && (
        <div
          style={{
            padding: 12,
            marginBottom: 12,
            border: "1px solid #c00",
            color: "#900",
          }}
        >
          {error}
        </div>
      )}

      {!sessionId && (
        <form
          onSubmit={handleStartInterview}
          style={{ display: "grid", gap: 10, marginBottom: 20 }}
        >
          <label>
            User ID:
            <input
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              style={{ width: "100%", padding: 8 }}
              required
            />
          </label>

          <label>
            Target Role:
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              style={{ width: "100%", padding: 8 }}
              required
            />
          </label>

          <label>
            Number of Questions (1–15):
            <input
              type="number"
              min={1}
              max={15}
              value={maxQuestions}
              onChange={(e) => setMaxQuestions(Number(e.target.value))}
              style={{ width: "100%", padding: 8 }}
              required
            />
          </label>

          <button
            type="submit"
            disabled={isLoading}
            style={{ padding: "10px 16px" }}
          >
            {isLoading ? "Starting..." : "Start Interview"}
          </button>
        </form>
      )}

      {sessionId && !isCompleted && (
        <form
          onSubmit={handleSendTurn}
          style={{
            padding: 16,
            border: "1px solid #ccc",
            borderRadius: 8,
            marginBottom: 20,
          }}
        >
          <p>
            <strong>
              Question {questionIndex} of {maxQuestions}:
            </strong>
          </p>
          <p style={{ fontSize: 18 }}>{currentQuestion}</p>

          <div style={{ marginTop: 10 }}>
            <button
              type="button"
              onClick={() => speakQuestion(currentQuestion)}
              disabled={isLoading || !currentQuestion}
            >
              Replay Question Audio
            </button>
          </div>

          <textarea
            rows={4}
            value={draftAnswer}
            onChange={(e) => {
              setDraftAnswer(e.target.value);
              finalTranscriptRef.current = e.target.value;
            }}
            placeholder={
              speechSupported
                ? "Click Start Speaking or type your answer here..."
                : "Type your answer here..."
            }
            style={{ width: "100%", padding: 8, marginTop: 12 }}
          />

          <div
            style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
              marginTop: 12,
            }}
          >
            {speechSupported &&
              (!isListening ? (
                <button
                  type="button"
                  onClick={startListening}
                  disabled={isLoading}
                >
                  Start Speaking
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopListening}
                  disabled={isLoading}
                >
                  Stop Listening
                </button>
              ))}

            <button type="submit" disabled={isLoading || !draftAnswer.trim()}>
              {isLoading ? "Sending..." : "Send Answer"}
            </button>

            <button
              type="button"
              onClick={handleEndEarly}
              disabled={isLoading || isListening}
            >
              End Interview Early
            </button>
          </div>
        </form>
      )}

      <div>
        <h3>Session Transcript</h3>
        {logs.length === 0 ? (
          <p style={{ color: "#666" }}>No turns recorded yet.</p>
        ) : (
          <ul
            style={{ listStyle: "none", padding: 0, display: "grid", gap: 8 }}
          >
            {logs.map((item) => (
              <li
                key={item.id}
                style={{
                  padding: 10,
                  borderRadius: 6,
                  border: "1px solid #ddd",
                }}
              >
                <strong>{item.sender === "ai" ? "Interviewer" : "You"}:</strong>{" "}
                {item.text}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default InterviewSimulator;
