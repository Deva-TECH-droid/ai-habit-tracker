import { useState, useEffect, useRef } from "react";
import { Bot, Send, X, RefreshCw } from "lucide-react";
import Markdown from "./Markdown.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const SAMPLES = [
  "What should I eat to build better habits?",
  "How can I improve my cricket practice routine?",
  "Give me a morning routine plan for better health.",
];

export default function AIChat() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: `Hi ${user?.name || "Devansh"}! I am Sona, your personal AI chatbot. Ask me anything about your diet, habits, or routines, and I will help clarify all your doubts just like ChatGPT.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages, open]);

  const send = async (text) => {
    const q = (text ?? input).trim();
    if (!q || loading) return;
    setInput("");
    const updatedMessages = [...messages, { role: "user", content: q }];
    setMessages(updatedMessages);
    setLoading(true);
    try {
      const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
      const SYSTEM_PROMPT = `You are Sona, a friendly and expert AI chatbot acting as a personal diet, habit, and routine coach. The user's name is ${user?.name || "Devansh"}. Be concise, helpful, motivating, and clarify any doubts they have about their health, diet, and habits.`;

      // Build conversation history for Gemini (skip first assistant greeting)
      const history = updatedMessages.slice(1, -1).map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

      const requestBody = {
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
        contents: [
          ...history,
          { role: "user", parts: [{ text: q }] },
        ],
        generationConfig: {
          temperature: 0.8,
          maxOutputTokens: 1024,
        },
      };

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        }
      );

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData?.error?.message || "Gemini API error");
      }

      const data = await response.json();
      const resText =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        "I could not generate a response. Please try again.";

      setMessages((m) => [...m, { role: "assistant", content: resText }]);
    } catch (err) {
      console.error("Sona AI error:", err);
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: `❌ Error: ${err.message || "Could not connect to AI. Please try again."}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-20 md:bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-2xl shadow-brand-500/40 flex items-center justify-center hover:scale-105 active:scale-95 transition"
        aria-label="AI Chat"
      >
        {open ? <X size={22} /> : <Bot size={22} />}
      </button>

      {open && (
        <div className="fixed bottom-36 md:bottom-24 right-6 z-40 w-[min(92vw,380px)] h-[min(70vh,520px)] glass-strong rounded-2xl flex flex-col animate-slide-up shadow-2xl overflow-hidden">
          <div className="px-4 py-3 border-b divider flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center shadow-md shadow-brand-500/30">
              <Bot size={16} />
            </div>
            <div>
              <div className="text-sm font-medium">Sona AI</div>
              <div className="text-xs text-muted">Your AI Diet &amp; Habit Coach</div>
            </div>
          </div>

          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 py-3 space-y-3"
          >
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"
                  }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === "user"
                    ? "bg-gradient-to-br from-brand-500 to-brand-700 text-white rounded-br-md shadow-md shadow-brand-500/30"
                    : "glass rounded-bl-md"
                    }`}
                >
                  {m.role === "user" ? m.content : <Markdown>{m.content}</Markdown>}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="glass rounded-2xl rounded-bl-md px-3.5 py-2.5 text-sm text-soft flex items-center gap-2">
                  <RefreshCw size={12} className="animate-spin" />
                  Sona is thinking...
                </div>
              </div>
            )}
            {messages.length === 1 && (
              <div className="pt-2 space-y-1.5">
                {SAMPLES.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => send(s)}
                    className="block w-full text-left text-xs rounded-lg glass hover:bg-[var(--surface-hover)] px-3 py-2 text-soft"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="p-3 border-t divider flex gap-2"
          >
            <input
              className="input"
              placeholder="Ask Sona anything..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              type="submit"
              className="btn-primary px-3"
              disabled={loading}
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
