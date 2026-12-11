import React, { useState } from "react";

const FEEDBACK_API_BASE =
  import.meta.env.VITE_FEEDBACK_API_URL || "http://localhost:9000/api/feedback";

export interface TurnSummaryItem {
  id: number;
  questionIndex: number;
  questionText: string;
  userAnswer?: string | null;
  score?: number | null;
  feedback?: string | null;
}

export interface TurnFeedbackResponse {
  turnId: number;
  interviewId: number;
  questionIndex: number;
  score: number;
  feedback: string;
}

export interface OverallFeedbackResponse {
  interviewId: number;
  overallScore: number;
  overallFeedback: string;
  totalTurnsEvaluated: number;
}

interface ApiEnvelope<T> {
  success?: boolean;
  error?: string;
  message?: string;
  data?: T;
}

interface InterviewFeedbackPanelProps {
  interviewId?: number | null;
  userId?: string;
  turns?: TurnSummaryItem[];
  authToken?: string | null;
}

async function parseJsonResponse<T>(res: Response): Promise<ApiEnvelope<T>> {
  const raw = await res.text();
  if (!raw) {
    return {
      success: res.ok,
      error: res.ok ? undefined : `HTTP ${res.status}`,
    };
  }
  try {
    return JSON.parse(raw) as ApiEnvelope<T>;
  } catch {
    return { success: false, error: raw };
  }
}

export function InterviewFeedbackPanel({
  interviewId: initialInterviewId = null,
  userId: initialUserId = "1",
  turns: initialTurns = [],
  authToken = null,
}: InterviewFeedbackPanelProps) {
  const [interviewIdInput, setInterviewIdInput] = useState<string>(
    initialInterviewId ? String(initialInterviewId) : "",
  );
  const [userIdInput, setUserIdInput] = useState<string>(initialUserId);
  const [turnIdInput, setTurnIdInput] = useState<string>(
    initialTurns[0]?.id ? String(initialTurns[0].id) : "",
  );

  const [turnsState, setTurnsState] = useState<TurnSummaryItem[]>(initialTurns);
  const [turnFeedbackMap, setTurnFeedbackMap] = useState<
    Record<number, TurnFeedbackResponse>
  >({});
  const [overallFeedback, setOverallFeedback] =
    useState<OverallFeedbackResponse | null>(null);

  const [loadingTurnId, setLoadingTurnId] = useState<number | null>(null);
  const [loadingOverall, setLoadingOverall] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const parsedInterviewId = Number(interviewIdInput);
  const hasValidInterviewId =
    Number.isInteger(parsedInterviewId) && parsedInterviewId > 0;

  function buildHeaders(): HeadersInit {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    return headers;
  }

  async function handleGenerateTurnFeedback(targetTurnId: number) {
    if (!hasValidInterviewId) {
      setError("Enter a valid numeric interviewId first.");
      return;
    }
    if (!Number.isInteger(targetTurnId) || targetTurnId <= 0) {
      setError("Enter a valid numeric turnId.");
      return;
    }

    setError(null);
    setLoadingTurnId(targetTurnId);

    try {
      const res = await fetch(
        `${FEEDBACK_API_BASE}/${parsedInterviewId}/turns/${targetTurnId}/feedback`,
        {
          method: "POST",
          headers: buildHeaders(),
          body: JSON.stringify({
            userId: userIdInput.trim() || undefined,
          }),
        },
      );

      const json = await parseJsonResponse<TurnFeedbackResponse>(res);
      if (!res.ok || json.success === false || !json.data) {
        throw new Error(
          json.error || json.message || "Failed to generate turn feedback",
        );
      }

      const result = json.data;
      setTurnFeedbackMap((prev) => ({
        ...prev,
        [result.turnId]: result,
      }));

      setTurnsState((prev) =>
        prev.map((t) =>
          t.id === result.turnId
            ? { ...t, score: result.score, feedback: result.feedback }
            : t,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error generating turn feedback",
      );
    } finally {
      setLoadingTurnId(null);
    }
  }

  async function handleGenerateOverallFeedback() {
    if (!hasValidInterviewId) {
      setError("Enter a valid numeric interviewId first.");
      return;
    }

    setError(null);
    setLoadingOverall(true);

    try {
      const res = await fetch(
        `${FEEDBACK_API_BASE}/${parsedInterviewId}/overall-feedback`,
        {
          method: "POST",
          headers: buildHeaders(),
          body: JSON.stringify({
            userId: userIdInput.trim() || undefined,
          }),
        },
      );

      const json = await parseJsonResponse<OverallFeedbackResponse>(res);
      if (!res.ok || json.success === false || !json.data) {
        throw new Error(
          json.error || json.message || "Failed to generate overall feedback",
        );
      }

      setOverallFeedback(json.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error generating overall feedback",
      );
    } finally {
      setLoadingOverall(false);
    }
  }

  const manualTurnId = Number(turnIdInput);

  return (
    <div
      style={{
        maxWidth: 720,
        margin: "2rem auto",
        fontFamily: "sans-serif",
        display: "grid",
        gap: 16,
      }}
    >
      <h2>Interview Feedback & Scoring</h2>

      {error && (
        <div
          style={{
            padding: 12,
            border: "1px solid #c00",
            color: "#900",
            borderRadius: 6,
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
          padding: 14,
          border: "1px solid #ddd",
          borderRadius: 8,
        }}
      >
        <label style={{ display: "grid", gap: 4 }}>
          <span>Interview ID:</span>
          <input
            type="number"
            min={1}
            value={interviewIdInput}
            onChange={(e) => setInterviewIdInput(e.target.value)}
            placeholder="e.g. 1"
            style={{ padding: 8 }}
          />
        </label>

        <label style={{ display: "grid", gap: 4 }}>
          <span>User ID:</span>
          <input
            type="text"
            value={userIdInput}
            onChange={(e) => setUserIdInput(e.target.value)}
            placeholder="e.g. 1"
            style={{ padding: 8 }}
          />
        </label>

        <label style={{ display: "grid", gap: 4 }}>
          <span>Turn ID (for single turn):</span>
          <input
            type="number"
            min={1}
            value={turnIdInput}
            onChange={(e) => setTurnIdInput(e.target.value)}
            placeholder="e.g. 1"
            style={{ padding: 8 }}
          />
        </label>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={() => handleGenerateTurnFeedback(manualTurnId)}
          disabled={
            !hasValidInterviewId ||
            !Number.isInteger(manualTurnId) ||
            manualTurnId <= 0 ||
            loadingTurnId === manualTurnId
          }
          style={{ padding: "10px 14px" }}
        >
          {loadingTurnId === manualTurnId
            ? "Scoring Turn..."
            : "Evaluate Turn Feedback"}
        </button>

        <button
          type="button"
          onClick={handleGenerateOverallFeedback}
          disabled={!hasValidInterviewId || loadingOverall}
          style={{ padding: "10px 14px" }}
        >
          {loadingOverall
            ? "Generating Overall Feedback..."
            : "Generate Overall Feedback"}
        </button>
      </div>

      {overallFeedback && (
        <div
          style={{
            padding: 16,
            border: "1px solid #bbb",
            borderRadius: 8,
          }}
        >
          <h3>
            Overall Score: {overallFeedback.overallScore} / 10 (
            {overallFeedback.totalTurnsEvaluated} turns)
          </h3>
          <p style={{ whiteSpace: "pre-line", marginBottom: 0 }}>
            {overallFeedback.overallFeedback}
          </p>
        </div>
      )}

      {Object.keys(turnFeedbackMap).length > 0 && (
        <div style={{ display: "grid", gap: 10 }}>
          <h3>Turn Evaluation Results</h3>
          {Object.values(turnFeedbackMap).map((item) => (
            <div
              key={item.turnId}
              style={{
                padding: 14,
                border: "1px solid #ddd",
                borderRadius: 8,
              }}
            >
              <strong>
                Turn #{item.turnId} (Q{item.questionIndex}) — Score: {item.score}{" "}
                / 10
              </strong>
              <p style={{ marginTop: 6, marginBottom: 0 }}>{item.feedback}</p>
            </div>
          ))}
        </div>
      )}

      {turnsState.length > 0 && (
        <div style={{ display: "grid", gap: 10 }}>
          <h3>Interview Turns</h3>
          {turnsState.map((turn) => {
            const fb = turnFeedbackMap[turn.id];
            const score = fb ? fb.score : turn.score;
            const feedbackText = fb ? fb.feedback : turn.feedback;

            return (
              <div
                key={turn.id}
                style={{
                  padding: 14,
                  border: "1px solid #e0e0e0",
                  borderRadius: 8,
                  display: "grid",
                  gap: 6,
                }}
              >
                <div>
                  <strong>
                    Q{turn.questionIndex} (Turn ID: {turn.id}):
                  </strong>{" "}
                  {turn.questionText}
                </div>
                {turn.userAnswer && (
                  <div>
                    <strong>Answer:</strong> {turn.userAnswer}
                  </div>
                )}
                {typeof score === "number" && (
                  <div>
                    <strong>Score:</strong> {score} / 10
                  </div>
                )}
                {feedbackText && (
                  <div>
                    <strong>Feedback:</strong> {feedbackText}
                  </div>
                )}
                <div>
                  <button
                    type="button"
                    onClick={() => handleGenerateTurnFeedback(turn.id)}
                    disabled={loadingTurnId === turn.id}
                  >
                    {loadingTurnId === turn.id
                      ? "Evaluating..."
                      : "Evaluate This Turn"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default InterviewFeedbackPanel;