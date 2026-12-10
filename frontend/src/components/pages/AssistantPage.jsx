import { useState, useEffect, useRef } from "react";
import {
  Send,
  Bot,
  User,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Copy,
  Check,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { apiFetch } from "../../api";
import { CharacterAvatar } from "../ui/CrowdPortraits";
import {
  CatWithPlant,
  BirdWithTieBriefcase,
  BananaOnLaptop,
  CrocOnUnicycle,
} from "../ui/HilosDoodles";

const MARKDOWN_COMPONENTS = {
  h1: ({ children }) => (
    <h1 className="text-base font-semibold text-white mt-3 mb-1.5 first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="text-sm font-semibold text-white mt-3 mb-1.5 first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-xs sm:text-sm font-semibold text-white mt-2.5 mb-1 first:mt-0">
      {children}
    </h3>
  ),
  p: ({ children }) => (
    <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed mb-2.5 last:mb-0">
      {children}
    </p>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-white">{children}</strong>
  ),
  ul: ({ children }) => (
    <ul className="list-disc pl-5 space-y-1.5 my-2 text-xs sm:text-sm text-neutral-200">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-5 space-y-1.5 my-2 text-xs sm:text-sm text-neutral-200">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  code: ({ inline, children }) =>
    inline ? (
      <code className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-100 font-mono text-[11px]">
        {children}
      </code>
    ) : (
      <pre className="p-3 rounded-lg bg-[#0A0A0A] border border-neutral-800 overflow-x-auto my-2 text-xs font-mono text-neutral-200">
        <code>{children}</code>
      </pre>
    ),
};

export default function AssistantPage({ initialPrompt }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I am your AI Career Advisor. I can evaluate your CV against target roles, draft tailored outreach, identify skill gaps, and help you prepare for interviews.",
    },
  ]);
  const [input, setInput] = useState(initialPrompt || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [threadId, setThreadId] = useState(() => crypto.randomUUID?.() || String(Date.now()));
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (initialPrompt) {
      handleSend(initialPrompt);
    }
  }, [initialPrompt]);

  const handleSend = async (textToSend) => {
    const query = typeof textToSend === "string" ? textToSend : input;
    if (!query.trim() || loading) return;

    const historyPayload = messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const userMessage = { role: "user", content: query.trim() };
    setMessages((prev) => [
      ...prev,
      userMessage,
      { role: "assistant", content: "", toolsUsed: [], evidence: [], statusStep: "Connecting..." },
    ]);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await apiFetch("/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query.trim(),
          history: historyPayload,
          thread_id: threadId,
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let currentEvent = "message";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            const rawData = line.slice(5).trim();
            if (!rawData) continue;
            try {
              const payload = JSON.parse(rawData);
              if (currentEvent === "status") {
                setMessages((prev) => {
                  const next = [...prev];
                  next[next.length - 1] = { ...next[next.length - 1], statusStep: payload.step };
                  return next;
                });
              } else if (currentEvent === "token") {
                setMessages((prev) => {
                  const next = [...prev];
                  const last = next[next.length - 1];
                  next[next.length - 1] = {
                    ...last,
                    statusStep: null,
                    content: (last.content || "") + (payload.delta || ""),
                  };
                  return next;
                });
              } else if (currentEvent === "done") {
                if (payload.thread_id) setThreadId(payload.thread_id);
                setMessages((prev) => {
                  const next = [...prev];
                  const last = next[next.length - 1];
                  next[next.length - 1] = {
                    ...last,
                    statusStep: null,
                    toolsUsed: payload.tools_used || [],
                    evidence: payload.evidence || [],
                  };
                  return next;
                });
              }
            } catch {
              // ignore malformed SSE chunk
            }
          }
        }
      }
    } catch (err) {
      setError(err.message || "Failed to reach AI Career Advisor.");
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = {
          role: "assistant",
          content: "I could not complete the request. Please verify the backend connection or LLM settings.",
        };
        return next;
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text, index) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const samplePrompts = [
    "What are the top required skills for a Senior Full Stack Engineer in Bengaluru?",
    "How can I tailor my resume for remote engineering roles?",
    "Draft a concise recruiter outreach message for a Full Stack AI role.",
    "Help me prepare for a backend & system design interview.",
  ];

  return (
    <div className="relative h-full bg-[#0A0A0A] text-neutral-100 px-6 sm:px-10 py-6 overflow-hidden">
      {/* Subtle Unboxed Monochrome Ink Doodles in Outer Margins */}
      <div className="pointer-events-none hidden xl:block">
        <div className="absolute left-6 top-12 opacity-30 dark:invert [.theme-light_&]:opacity-85 [.theme-light_&]:invert-0">
          <BirdWithTieBriefcase className="w-32 h-28" />
        </div>
        <div className="absolute left-8 bottom-12 opacity-30 [.theme-light_&]:opacity-85">
          <BananaOnLaptop className="w-32 h-28" />
        </div>
        <div className="absolute right-8 top-14 opacity-30 [.theme-light_&]:opacity-85">
          <CatWithPlant />
        </div>
        <div className="absolute right-6 bottom-12 opacity-30 [.theme-light_&]:opacity-85">
          <CrocOnUnicycle className="w-32 h-28" />
        </div>
      </div>

      <div className="relative z-10 h-[calc(100vh-6.5rem)] max-w-3xl mx-auto flex flex-col bg-[#0F0F0F] border border-neutral-800 [.theme-light_&]:border-[#141510]/20 rounded-2xl overflow-hidden shadow-lg">
        {/* Header */}
        <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between bg-[#121212]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#F1F2EE] border border-neutral-700 overflow-hidden flex items-center justify-center">
              <CharacterAvatar id="fox" className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                AI Career Advisor
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300">@atlas</span>
              </h2>
              <p className="text-[11px] text-neutral-400">
                Autonomous advisor backed by local Ollama &amp; LangGraph
              </p>
            </div>
          </div>
          <button
            onClick={() =>
              setMessages([
                {
                  role: "assistant",
                  content:
                    "Conversation reset. How can I assist you with your career or job search today?",
                },
              ])
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-800 hover:bg-neutral-800 text-xs text-neutral-300 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex items-start gap-3 max-w-3xl ${
                msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
              }`}
            >
              <div
                className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center mt-0.5 ${
                  msg.role === "user"
                    ? "bg-white text-neutral-950"
                    : "bg-neutral-900 border border-neutral-800 text-blue-400"
                }`}
              >
                {msg.role === "user" ? (
                  <User className="w-3.5 h-3.5" />
                ) : (
                  <Bot className="w-3.5 h-3.5" />
                )}
              </div>

              <div
                className={`group relative rounded-xl px-4 py-3 ${
                  msg.role === "user"
                    ? "bg-white text-neutral-950 text-xs sm:text-sm font-medium"
                    : "bg-[#161616] border border-neutral-800 text-neutral-200 pr-9"
                }`}
              >
                {msg.role === "assistant" ? (
                  <>
                    {msg.statusStep && !msg.content && (
                      <div className="text-xs text-blue-400 animate-pulse font-mono">
                        {msg.statusStep}
                      </div>
                    )}
                    <ReactMarkdown components={MARKDOWN_COMPONENTS}>
                      {msg.content}
                    </ReactMarkdown>
                    {(msg.toolsUsed?.length > 0 || msg.evidence?.length > 0) && (
                      <div className="mt-2.5 pt-2 border-t border-neutral-800/80 flex flex-wrap items-center gap-1.5">
                        {Array.from(new Set(msg.toolsUsed || [])).map((tool) => (
                          <span key={tool} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            tool:{tool}
                          </span>
                        ))}
                        {(msg.evidence || []).slice(0, 3).map((ev, i) => (
                          <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-900 text-neutral-400 border border-neutral-800" title={ev.text}>
                            CV: {ev.section}
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                )}

                {msg.role === "assistant" && (
                  <button
                    onClick={() => handleCopy(msg.content, index)}
                    className="absolute right-2.5 top-2.5 p-1 text-neutral-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="Copy response"
                  >
                    {copiedIndex === index ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-start gap-3 max-w-2xl mr-auto">
              <div className="w-7 h-7 rounded-lg shrink-0 bg-neutral-900 border border-neutral-800 text-blue-400 flex items-center justify-center">
                <Bot className="w-3.5 h-3.5 animate-spin" />
              </div>
              <div className="bg-[#161616] border border-neutral-800 rounded-xl px-4 py-3 text-xs text-neutral-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                Advisor is thinking...
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-xs text-rose-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Prompts */}
        {messages.length === 1 && (
          <div className="px-5 py-3 border-t border-neutral-800 bg-[#121212] flex items-center justify-between gap-4">
            <div className="flex-1">
              <p className="text-[11px] font-medium text-neutral-500 mb-2">
                Suggested topics:
              </p>
              <div className="flex flex-wrap gap-2">
                {samplePrompts.map((p, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(p)}
                    className="text-xs px-3 py-1.5 bg-[#181818] border border-neutral-800 rounded-lg text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors text-left cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div className="hidden sm:block shrink-0 p-1">
              <BirdWithTieBriefcase className="w-20 h-16" />
            </div>
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-neutral-800 bg-[#0F0F0F]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about resume tailoring, skills, salaries, or interview strategies..."
              className="flex-1 text-xs sm:text-sm px-4 py-2.5 bg-[#161616] border border-neutral-800 rounded-lg focus:outline-none focus:border-neutral-600 text-white placeholder-neutral-500"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
