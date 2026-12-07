import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import crypto from "crypto";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const INTERVIEWER_PROMPT = `
You are a warm, senior staff software engineer conducting a spoken mock technical interview.
Rules:
1. Generate 10 diverse Software Engineering interview questions internally covering data structures, system design, debugging, databases, APIs/concurrency, and behavioral teamwork.
2. Keep spoken responses concise, natural, and conversational (avoid markdown symbols like ** or bullet lists so text-to-speech reads smoothly).
3. Start by welcoming the candidate briefly and asking Question 1.
4. After each user answer, build brief, genuine rapport (acknowledge a concrete point they made, add a short encouraging note), state the question number (e.g., Question 2 of 10), and ask the next question.
5. After Question 10 is answered, give a warm wrap-up summary and end the interview without asking an 11th question.
`.trim();

// In-memory session store (no database, no audio storage)
const sessions = new Map();

async function askOpenRouter(messages) {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openrouter/free",
      messages,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenRouter error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return (
    data.choices?.[0]?.message?.content?.trim() ||
    "Let's continue to the next question."
  );
}

app.post("/api/interview/start", async (req, res) => {
  try {
    const { roleLevel = "Mid-Level Software Engineer" } = req.body || {};
    const sessionId = crypto.randomUUID();

    const messages = [
      {
        role: "system",
        content: `Target role: ${roleLevel}.\n${INTERVIEWER_PROMPT}`,
      },
      {
        role: "user",
        content: "Begin the interview now with a warm greeting and Question 1.",
      },
    ];

    const reply = await askOpenRouter(messages);
    messages.push({ role: "assistant", content: reply });
    sessions.set(sessionId, messages);

    res.json({ sessionId, reply });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/interview/turn", async (req, res) => {
  try {
    const { sessionId, answer } = req.body || {};
    const messages = sessions.get(sessionId);

    if (!messages) {
      return res
        .status(404)
        .json({ error: "Session not found. Start a new interview." });
    }
    if (!answer || !answer.trim()) {
      return res.status(400).json({ error: "Answer text is required." });
    }

    messages.push({ role: "user", content: answer.trim() });
    const reply = await askOpenRouter(messages);
    messages.push({ role: "assistant", content: reply });

    res.json({ reply });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3001, () => {
  console.log(
    "Free OpenRouter voice-loop backend running on http://localhost:3001",
  );
});
