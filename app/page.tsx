"use client";

import { useState, useEffect, useRef } from "react";

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

const EXERCISES = [
  { id: "vocab", label: "Vocabulary", icon: "📖", desc: "Learn new words in context" },
  { id: "grammar", label: "Grammar", icon: "✏️", desc: "Fix sentences & fill gaps" },
  { id: "conversation", label: "Conversation", icon: "💬", desc: "Practice speaking scenarios" },
  { id: "reading", label: "Reading", icon: "📄", desc: "Comprehend short passages" },
];

const COLORS = {
  vocab: { bg: "#EAF3DE", border: "#639922", text: "#27500A", badge: "#3B6D11" },
  grammar: { bg: "#E6F1FB", border: "#378ADD", text: "#0C447C", badge: "#185FA5" },
  conversation: { bg: "#FAEEDA", border: "#BA7517", text: "#633806", badge: "#854F0B" },
  reading: { bg: "#EEEDFE", border: "#7F77DD", text: "#3C3489", badge: "#534AB7" },
};

function LoadingDots() {
  return (
    <div style={{ display: "flex", gap: 6, justifyContent: "center", padding: "2rem 0" }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{
          width: 8, height: 8, borderRadius: "50%", background: "#888",
          animation: `bounce 1s ease-in-out ${i * 0.15}s infinite`,
        }} />
      ))}
      <style>{`@keyframes bounce { 0%,80%,100%{transform:scale(0.6);opacity:0.4} 40%{transform:scale(1);opacity:1} }`}</style>
    </div>
  );
}

export default function Home() {
  const [level, setLevel] = useState("Beginner");
  const [activeType, setActiveType] = useState("vocab");
  const [question, setQuestion] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const generatingRef = useRef(false);

  async function fetchQuestion() {
    if (generatingRef.current) return;
    generatingRef.current = true;
    setLoading(true);
    setAnswered(false);
    setSelectedIdx(null);
    setError(null);
    setQuestion(null);

    try {
      const prompt = `Create ONE ${activeType} English exercise for a ${level} learner.
Return ONLY JSON, no markdown, no backticks:
{
  "question": "question text",
  "options": ["A","B","C","D"],
  "correctIndex": 0,
  "explanation": "short explanation"
}`;

const res = await fetch("/api/generate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
          model: "claude-sonnet-4-5",
          max_tokens: 500,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error?.message || `API error ${res.status}`);
      }

      const text = (data.content || []).map((b: any) => b.text || "").join("").trim();
      if (!text) throw new Error("Empty response from Claude");

      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("No JSON found in response");

      const parsed = JSON.parse(jsonMatch[0]);
      setQuestion(parsed);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to load question. Please try again.");
    } finally {
      generatingRef.current = false;
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchQuestion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeType, level]);

  function handleAnswer(idx: number) {
    if (answered) return;
    setSelectedIdx(idx);
    setAnswered(true);
  }

  const c = COLORS[activeType as keyof typeof COLORS];

  return (
    <main style={{ minHeight: "100vh", background: "#fafafa", padding: "40px 20px", fontFamily: "Arial" }}>
      <div style={{ maxWidth: 700, margin: "0 auto" }}>
        <h1 style={{ fontSize: 40, marginBottom: 8 }}>English Learning App 🚀</h1>
        <p style={{ color: "#666", marginBottom: 30 }}>AI-powered English exercises</p>

        {/* LEVELS */}
        <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
          {LEVELS.map((lvl) => (
            <button key={lvl} onClick={() => setLevel(lvl)} style={{
              padding: "10px 16px", borderRadius: 999, border: "none", cursor: "pointer",
              background: lvl === level ? "#111" : "#e5e5e5",
              color: lvl === level ? "white" : "black",
            }}>
              {lvl}
            </button>
          ))}
        </div>

        {/* EXERCISE TYPES */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 12, marginBottom: 24 }}>
          {EXERCISES.map((ex) => (
            <button key={ex.id} onClick={() => setActiveType(ex.id)} style={{
              padding: 20, borderRadius: 16, textAlign: "left", cursor: "pointer",
              border: activeType === ex.id ? `2px solid ${c.border}` : "2px solid #ddd",
              background: activeType === ex.id ? c.bg : "white",
            }}>
              <div style={{ fontSize: 30 }}>{ex.icon}</div>
              <div style={{ fontWeight: 700, marginTop: 8 }}>{ex.label}</div>
              <div style={{ color: "#666", fontSize: 14, marginTop: 4 }}>{ex.desc}</div>
            </button>
          ))}
        </div>

        {/* QUESTION CARD */}
        <div style={{ background: "white", borderRadius: 20, padding: 24, border: `2px solid ${c.border}` }}>
          {loading && <LoadingDots />}

          {!loading && error && (
            <div style={{ textAlign: "center", padding: "1rem 0" }}>
              <p style={{ color: "#dc2626", marginBottom: 16 }}>⚠️ {error}</p>
              <button onClick={fetchQuestion} style={{
                padding: "12px 20px", borderRadius: 12, border: "none",
                background: c.badge, color: "white", cursor: "pointer", fontWeight: 700,
              }}>
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && question && (
            <>
              <h2 style={{ marginBottom: 20, lineHeight: 1.5 }}>{question.question}</h2>

              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {question.options.map((opt: string, idx: number) => {
                  const correct = idx === question.correctIndex;
                  const selected = idx === selectedIdx;
                  let bg = "white";
                  let border = "#ddd";
                  if (answered) {
                    if (correct) { bg = "#dcfce7"; border = "#16a34a"; }
                    else if (selected) { bg = "#fee2e2"; border = "#dc2626"; }
                  }
                  return (
                    <button key={idx} onClick={() => handleAnswer(idx)} style={{
                      padding: "14px 16px", borderRadius: 12, textAlign: "left",
                      cursor: answered ? "default" : "pointer", fontSize: 15,
                      border: `2px solid ${border}`, background: bg,
                    }}>
                      {opt}
                    </button>
                  );
                })}
              </div>

              {answered && (
                <div style={{ marginTop: 20, padding: 16, borderRadius: 12, background: "#f5f5f5" }}>
                  <strong>Explanation:</strong>
                  <p style={{ marginTop: 8, color: "#555" }}>{question.explanation}</p>
                </div>
              )}

              <button onClick={fetchQuestion} style={{
                marginTop: 20, padding: "12px 20px", borderRadius: 12, border: "none",
                background: c.badge, color: "white", cursor: "pointer", fontWeight: 700,
              }}>
                Next Question →
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}