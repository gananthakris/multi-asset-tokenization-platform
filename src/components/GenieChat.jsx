import { useEffect, useMemo, useRef, useState } from "react";

function buildInitialMessage(asset) {
  if (asset.genieGreeting) {
    return `${asset.genieGreeting} You are standing at ${asset.worldStopLabel}, and I can explain my story, value, and token model from here.`;
  }
  return `Hi. I am the ${asset.name}, and you found me at ${asset.worldStopLabel}. Ask me anything about my story, value, or ownership model.`;
}

// ─── SEND VIA BACKEND RAG ENDPOINT ───────────────────────────────────────────
// Falls back to direct Gemini call if the backend is unavailable.
async function sendViaBackend(assetId, message, history) {
  const res = await fetch("/api/chat", {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({ assetId, message, history }),
  });
  if (!res.ok) throw new Error(`Backend returned ${res.status}`);
  return res.json(); // { reply, sources, agentTrace, grounded }
}

async function sendViaGeminiDirect(asset, message, chatRef, aiRef) {
  if (!aiRef.current) {
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    aiRef.current = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);
  }
  if (!chatRef.current) {
    const model = aiRef.current.getGenerativeModel({ model: "gemini-2.5-flash" });
    chatRef.current = model.startChat({
      history: [
        { role: "user",  parts: [{ text: asset.genieContext }] },
        { role: "model", parts: [{ text: `Understood. I am the ${asset.name} at ${asset.worldStopLabel}.` }] },
      ],
    });
  }
  const result = await chatRef.current.sendMessage(message);
  return { reply: result.response.text(), grounded: false };
}

// ─── COMPONENT ────────────────────────────────────────────────────────────────
function GenieChat({ asset, onClose }) {
  const initialMessage = useMemo(() => buildInitialMessage(asset), [asset]);

  const [messages, setMessages] = useState([{ role: "assistant", text: initialMessage }]);
  const [input,    setInput]    = useState("");
  const [loading,  setLoading]  = useState(false);

  // Fallback refs (used only when backend is unreachable)
  const chatRef    = useRef(null);
  const aiRef      = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    setMessages([{ role: "assistant", text: initialMessage }]);
    chatRef.current = null;
  }, [asset.id, initialMessage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userText = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", text: userText }]);
    setLoading(true);

    try {
      // Pass only user messages as history (skip the initial greeting)
      const history = messages.filter(m => m.role === "user" || (m.role === "assistant" && m !== messages[0]));

      let reply, grounded;

      try {
        // ── Primary path: RAG backend ──────────────────────────────────────────
        ({ reply, grounded } = await sendViaBackend(asset.id, userText, history));
      } catch {
        // ── Fallback: direct Gemini (no backend) ──────────────────────────────
        console.warn("[GenieChat] Backend unreachable — falling back to direct Gemini.");
        ({ reply, grounded } = await sendViaGeminiDirect(asset, userText, chatRef, aiRef));
      }

      setMessages(prev => [...prev, { role: "assistant", text: reply, grounded }]);
    } catch (err) {
      console.error("[GenieChat] All inference paths failed:", err);
      setMessages(prev => [...prev, {
        role: "assistant",
        text: "I couldn't reach the AI right now. Please check your connection and try again.",
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  return (
    <div className="genie-panel" style={{ "--accent": asset.color }}>
      <div className="genie-header">
        <div className="genie-avatar-icon" style={{ "--accent": asset.color }}>
          <svg width="40" height="48" viewBox="0 0 40 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="20" cy="42" rx="6" ry="4" fill={asset.color} fillOpacity="0.14" />
            <ellipse cx="20" cy="37" rx="8" ry="9" fill="#15314C" fillOpacity="0.92" />
            <circle cx="20" cy="18" r="8" fill="#1D4E63" />
            <path d="M14 12C16 8 24 8 26 12" stroke="#FFE6B2" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="17.2" cy="18" r="1.3" fill="#E0F7FF" />
            <circle cx="22.8" cy="18" r="1.3" fill="#E0F7FF" />
            <path d="M17 22.5C18.5 24 21.5 24 23 22.5" stroke="#9DDCF1" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M13 31.5C15 29.5 17.5 28.5 20 28.5C22.5 28.5 25 29.5 27 31.5" stroke="#4FB8D9" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </div>

        <div className="genie-header__text">
          <h2>{asset.name}</h2>
          <span className="genie-subtitle">{asset.worldStopLabel} · Gemini AI</span>
        </div>

        <button type="button" className="close-btn" onClick={onClose}>✕</button>
      </div>

      <div className="genie-context">
        <img className="genie-context__image" src={asset.hologramImage} alt={asset.name} />
        <span className="panel-eyebrow">{asset.worldStopId}</span>
        <p>{asset.worldTeaser}</p>
      </div>

      <div className="genie-messages">
        {messages.map((msg, i) => (
          <div key={`${msg.role}-${i}`} className={`message ${msg.role}`}>
            {msg.role === "assistant" && (
              <span className="msg-avatar" style={{ color: asset.color }}>◈</span>
            )}
            <div className="msg-bubble">
              {msg.text}
              {msg.grounded && (
                <span className="msg-grounded" title="Response grounded in asset registry data">⬡ grounded</span>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="message assistant">
            <span className="msg-avatar" style={{ color: asset.color }}>◈</span>
            <div className="msg-bubble typing"><span /><span /><span /></div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="genie-input-row">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Ask ${asset.name} about this stop...`}
          disabled={loading}
        />
        <button type="button" onClick={sendMessage} disabled={loading || !input.trim()}>
          {loading ? "..." : "Send"}
        </button>
      </div>
    </div>
  );
}

export default GenieChat;
