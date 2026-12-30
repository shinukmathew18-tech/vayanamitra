import { useRef, useState } from "react";
import { playMalayalamAudio } from "../lib/audioPlayer";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

const QUICK_PROMPTS = [
  "‘വിദ്യാലയം’ എന്ന വാക്ക് പിരിച്ചു വായിക്കാമോ?",
  "‘ന’ ഉം ‘ത’ ഉം തമ്മിലുള്ള വ്യത്യാസം എന്താണ്?",
  "‘ക’ യ്ക്ക് ചിഹ്നങ്ങൾ ചേർത്ത് പറഞ്ഞു തരാമോ?",
  "ചെറിയൊരു ഗുണപാഠ കഥ പറഞ്ഞു തരാമോ?",
];

export default function AiTutor({
  studentName = "കൂട്ടുകാരാ",
  fontFamily = "Manjari",
  paperTheme = { bg: "#FDF6E3" },
}) {
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      sender: "ai",
      text: `ഹലോ ${studentName}! ഞാൻ നിങ്ങളുടെ വായനാമിത്രം AI ടീച്ചറാണ്. മലയാളം വാക്കുകൾ, അക്ഷരങ്ങൾ, അല്ലെങ്കിൽ സ്കൂൾ പാഠങ്ങളെക്കുറിച്ച് എന്ത് സംശയവും ചോദിക്കൂ!`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [autoSpeakSlow, setAutoSpeakSlow] = useState(true);
  const [error, setError] = useState("");
  const recognitionRef = useRef(null);

  const speak = async (text, slow = false, msgId = null) => {
    if (!text?.trim()) return;
    setSpeakingId(msgId);
    try {
      await playMalayalamAudio(text, slow, () => setSpeakingId(null));
    } catch {
      setSpeakingId(null);
    }
  };

  const askAi = async (rawQuestion) => {
    const question = (rawQuestion ?? input).trim();
    if (!question || loading) return;

    setError("");
    setInput("");
    const userMsg = { id: `u-${Date.now()}`, sender: "user", text: question };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/ai-tutor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          history: messages.slice(-6).map((m) => ({
            sender: m.sender,
            text: m.text,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "AI-യുമായി കണക്ട് ചെയ്യാൻ കഴിഞ്ഞില്ല.");
      }

      const aiMsgId = `a-${Date.now()}`;
      const aiMsg = {
        id: aiMsgId,
        sender: "ai",
        text: data.answer,
      };
      setMessages((prev) => [...prev, aiMsg]);

      // ഉത്തരം വരുന്ന ഉടനെ ഓട്ടോമാറ്റിക് ആയി വായിച്ചു കേൾപ്പിക്കുന്നു
      if (autoSpeak && data.answer) {
        speak(data.answer, autoSpeakSlow, aiMsgId);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("ഈ ബ്രൗസറിൽ വോയിസ് ഇൻപുട്ട് സപ്പോർട്ട് ചെയ്യുന്നില്ല. Chrome ഉപയോഗിച്ചു നോക്കൂ.");
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "ml-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setError("");
      setListening(true);
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => {
      setError("ശബ്ദം വ്യക്തമായില്ല. ഒന്നുകൂടി പറഞ്ഞു നോക്കൂ.");
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  return (
    <section
      style={{ backgroundColor: paperTheme.bg, fontFamily }}
      className="rounded-3xl border-2 border-slate-200 p-5 sm:p-6 shadow-sm space-y-4"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
        <div>
          <h2 className="text-xl font-black text-blue-950">
            🤖 വായനാമിത്രം AI ടീച്ചർ
          </h2>
          <p className="text-xs font-semibold text-slate-600">
            പഠനം സംബന്ധിച്ച എന്ത് സംശയവും എഴുതിയോ പറഞ്ഞോ ചോദിക്കാം — ഉത്തരം ഓട്ടോമാറ്റിക് ആയി വായിച്ചു തരും!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoSpeak((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
              autoSpeak
                ? "bg-emerald-100 border-emerald-400 text-emerald-950"
                : "bg-white border-slate-300 text-slate-600 hover:bg-slate-100"
            }`}
          >
            {autoSpeak ? "🔊 Auto-Speak: ON" : "🔇 Auto-Speak: OFF"}
          </button>

          {autoSpeak && (
            <button
              type="button"
              onClick={() => setAutoSpeakSlow((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                autoSpeakSlow
                  ? "bg-amber-100 border-amber-400 text-amber-950"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {autoSpeakSlow ? "🐢 Slow Voice" : "⚡ Normal Voice"}
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setMessages([
                {
                  id: "welcome-reset",
                  sender: "ai",
                  text: `പുതിയ ചോദ്യങ്ങൾ ചോദിക്കാം ${studentName}! ഇന്ന് നമ്മൾ ഏത് പാഠമാണ് പഠിക്കുന്നത്?`,
                },
              ])
            }
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            Clear Chat
          </button>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => askAi(prompt)}
            className="px-3 py-1.5 rounded-2xl bg-white hover:bg-blue-50 border border-blue-200 text-blue-950 text-xs font-bold transition disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Area */}
      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 py-2">
        {messages.map((msg) => {
          const isAi = msg.sender === "ai";
          return (
            <div
              key={msg.id}
              className={`flex ${isAi ? "justify-start" : "justify-end"}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-base sm:text-lg leading-relaxed shadow-xs space-y-2 ${
                  isAi
                    ? "bg-white border-2 border-indigo-200 text-slate-900"
                    : "bg-blue-900 text-white font-semibold"
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.text}</p>
                {isAi && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => speak(msg.text, false, msg.id)}
                      className={`px-3 py-1 rounded-lg border text-xs font-bold transition ${
                        speakingId === msg.id
                          ? "bg-blue-100 border-blue-400 text-blue-950"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-blue-50"
                      }`}
                    >
                      🔊 വീണ്ടും കേൾക്കാം
                    </button>
                    <button
                      type="button"
                      onClick={() => speak(msg.text, true, `${msg.id}-slow`)}
                      className={`px-3 py-1 rounded-lg border text-xs font-bold transition ${
                        speakingId === `${msg.id}-slow`
                          ? "bg-amber-100 border-amber-400 text-amber-950"
                          : "bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100"
                      }`}
                    >
                      🐢 പതുക്കെ കേൾക്കാം
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex justify-start">
            <div className="px-4 py-3 rounded-2xl bg-white border border-indigo-200 text-sm font-bold text-indigo-800 animate-pulse">
              ടീച്ചർ ഉത്തരം തയ്യാറാക്കുകയാണ്...
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
          {error}
        </div>
      )}

      {/* Input Bar with Voice Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          askAi();
        }}
        className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-2 border-t border-slate-200/80"
      >
        <button
          type="button"
          onClick={toggleVoiceInput}
          title="മലയാളത്തിൽ ചോദിക്കാൻ തൊടുക"
          className={`px-4 py-3 rounded-2xl border-2 text-sm font-black transition shrink-0 ${
            listening
              ? "bg-rose-600 border-rose-700 text-white animate-pulse"
              : "bg-white border-slate-300 text-slate-800 hover:bg-sky-50 hover:border-sky-400"
          }`}
        >
          {listening ? "🎤 കേൾക്കുന്നു..." : "🎤 പറയൂ"}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="പഠന സംബന്ധമായ ചോദ്യം ഇവിടെ ചോദിക്കൂ..."
          className="flex-1 min-w-[180px] rounded-2xl border-2 border-slate-300 bg-white px-4 py-3 text-base font-semibold focus:outline-none focus:ring-2 focus:ring-blue-800"
        />

        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-5 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-black shrink-0"
        >
          ചോദിക്കാം &rarr;
        </button>
      </form>
    </section>
  );
}