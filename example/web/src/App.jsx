import React, { useState, useRef } from "react";

export default function App() {
  const [roleLevel, setRoleLevel] = useState("Mid-Level Full Stack Engineer");
  const [sessionId, setSessionId] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | speaking | listening | thinking | ended
  const [messages, setMessages] = useState([]);
  const [liveDraft, setLiveDraft] = useState("");
  const [error, setError] = useState("");

  const recognitionRef = useRef(null);

  const speakText = (text, onDone) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.onend = () => {
      if (onDone) onDone();
    };
    utterance.onerror = () => {
      if (onDone) onDone();
    };
    setStatus("speaking");
    window.speechSynthesis.speak(utterance);
  };

  const listenForAnswer = (activeSessionId) => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "SpeechRecognition is not supported in this browser. Try Chrome or Edge.",
      );
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognitionRef.current = recognition;

    let finalTranscript = "";
    setLiveDraft("");
    setStatus("listening");

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += piece + " ";
        } else {
          interim += piece;
        }
      }
      setLiveDraft((finalTranscript + interim).trim());
    };

    recognition.onerror = (e) => {
      if (e.error !== "no-speech") {
        setError(`Microphone recognition error: ${e.error}`);
      }
    };

    recognition.onend = async () => {
      const spokenAnswer = finalTranscript.trim();
      setLiveDraft("");
      if (!spokenAnswer) {
        setStatus("listening");
        return;
      }

      setMessages((prev) => [...prev, { speaker: "You", text: spokenAnswer }]);
      setStatus("thinking");

      try {
        const res = await fetch("http://localhost:3001/api/interview/turn", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: activeSessionId,
            answer: spokenAnswer,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to get next turn");

        setMessages((prev) => [
          ...prev,
          { speaker: "Interviewer", text: data.reply },
        ]);
        speakText(data.reply, () => {
          listenForAnswer(activeSessionId);
        });
      } catch (err) {
        setError(err.message);
        setStatus("idle");
      }
    };

    recognition.start();
  };

  const startInterview = async () => {
    try {
      setError("");
      setMessages([]);
      setStatus("thinking");

      const res = await fetch("http://localhost:3001/api/interview/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleLevel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start interview");

      setSessionId(data.sessionId);
      setMessages([{ speaker: "Interviewer", text: data.reply }]);

      speakText(data.reply, () => {
        listenForAnswer(data.sessionId);
      });
    } catch (err) {
      setError(err.message);
      setStatus("idle");
    }
  };

  const stopInterview = () => {
    window.speechSynthesis.cancel();
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setStatus("ended");
  };

  return (
    <div
      style={{
        maxWidth: 680,
        margin: "40px auto",
        fontFamily: "system-ui, sans-serif",
        padding: 20,
      }}
    >
      <h2>Free SWE Mock Interviewer (OpenRouter + Browser Voice)</h2>
      <p style={{ color: "#555" }}>
        Status: <strong>{status}</strong> • Zero audio stored
      </p>

      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <select
          value={roleLevel}
          onChange={(e) => setRoleLevel(e.target.value)}
          style={{ padding: "10px 12px", borderRadius: 8 }}
        >
          <option value="Junior Software Engineer">Junior SWE</option>
          <option value="Mid-Level Full Stack Engineer">
            Mid-Level Full Stack
          </option>
          <option value="Senior Backend Engineer">Senior Backend</option>
        </select>

        <button
          onClick={startInterview}
          style={{
            padding: "10px 18px",
            background: "#111",
            color: "#fff",
            border: "none",
            borderRadius: 8,
          }}
        >
          Start Interview
        </button>

        {sessionId && (
          <button
            onClick={stopInterview}
            style={{
              padding: "10px 18px",
              background: "#dc2626",
              color: "#fff",
              border: "none",
              borderRadius: 8,
            }}
          >
            Stop
          </button>
        )}
      </div>

      {liveDraft && (
        <p style={{ color: "#059669", fontStyle: "italic" }}>
          Hearing you: "{liveDraft}"
        </p>
      )}

      {error && (
        <div
          style={{
            padding: 12,
            background: "#fee2e2",
            color: "#991b1b",
            borderRadius: 8,
            marginBottom: 14,
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          border: "1px solid #e5e7eb",
          borderRadius: 12,
          padding: 16,
          minHeight: 280,
          background: "#fafafa",
        }}
      >
        {messages.map((m, i) => (
          <div key={i} style={{ marginBottom: 12 }}>
            <strong
              style={{
                color: m.speaker === "Interviewer" ? "#2563eb" : "#059669",
              }}
            >
              {m.speaker}:
            </strong>{" "}
            <span>{m.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
