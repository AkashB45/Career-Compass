"use client";

import { useEffect, useRef, useState } from "react";
import axios from "axios";
import ThemeToggle from "@/components/ThemeToggle";
import { SignedIn, SignedOut, RedirectToSignIn } from "@clerk/nextjs";

type Sender = "user" | "bot";

interface ChatMessage {
  sender: Sender;
  text: string;
  ts?: string;
}

interface ChatSession {
  id: string;
  title: string;
  modelType?: string;
  createdAt?: string;
  messages: ChatMessage[];
}

const API = process.env.NEXT_PUBLIC_BACKEND_URL;

const SUGGESTED_QUESTIONS: string[] = [
  "What roadmap should I follow for backend developer?",
  "How do I switch from web dev to cloud / DevOps?",
  "How can I improve my resume for product-based companies?",
  "What skills do I need for a data engineer role?",
];

const KNOWLEDGE_TOPICS: string[] = [
  "How to prepare for SDE internships?",
  "Explain the difference between monolith and microservices.",
  "Best way to structure projects in a resume.",
  "How to prepare for system design as a fresher?",
  "How to use LeetCode / GFG effectively?",
];

export default function CareerChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [modelType, setModelType] = useState<"normal" | "expert" | "hr">(
    "normal"
  );

  const [chatHistory, setChatHistory] = useState<ChatSession[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [savingChat, setSavingChat] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<any | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Scroll to bottom whenever messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Load chat history from backend on mount
  useEffect(() => {
    const loadHistory = async () => {
      try {
        setLoadingHistory(true);
        const { data } = await axios.get(`${API}/history/chat/all`);
        // Expecting: { items: ChatSession[] }
        if (Array.isArray(data?.items)) {
          setChatHistory(data.items);
        }
      } catch (e) {
        console.error("Error loading chat history:", e);
      } finally {
        setLoadingHistory(false);
      }
    };

    if (API) {
      loadHistory();
    }
  }, []);

  // ---------------- Voice Input (Speech-to-Text) ----------------
  const toggleRecording = () => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    if (!isRecording) {
      const recognition = new SpeechRecognition();
      recognition.lang = "en-US";
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput((prev) => (prev ? prev + " " + transcript : transcript));
      };

      recognition.onerror = (event: any) => {
        console.error("Speech recognition error:", event);
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsRecording(true);
    } else {
      recognitionRef.current?.stop();
      setIsRecording(false);
    }
  };

  // ---------------- Send Message ----------------
  const sendMessage = async (forcedInput?: string) => {
    const textToSend = (forcedInput ?? input).trim();
    if (!textToSend) return;

    const userMsg: ChatMessage = {
      sender: "user",
      text: textToSend,
      ts: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const { data } = await axios.post(`${API}/career-query/`, {
        question: textToSend,
        modelType,
      });

      const botText =
        typeof data?.answer === "string" && data.answer.trim().length > 0
          ? data.answer.trim()
          : "No response.";

      const botMsg: ChatMessage = {
        sender: "bot",
        text: botText,
        ts: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (e) {
      console.error("Career chat error:", e);
      const botMsg: ChatMessage = {
        sender: "bot",
        text: "AI service unavailable at the moment. Please try again later.",
        ts: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Save Chat to Backend ----------------
  const saveCurrentChat = async () => {
    if (messages.length === 0) {
      alert("No messages to save.");
      return;
    }

    try {
      setSavingChat(true);

      const firstUserMsg = messages.find((m) => m.sender === "user");
      const titleBase =
        firstUserMsg?.text?.slice(0, 40).replace(/\s+/g, " ") || "Career Chat";
      const title =
        titleBase.length === 40
          ? titleBase + "..."
          : titleBase || "Career Chat";

      const payload = {
        title,
        modelType,
        messages,
      };

      const { data } = await axios.post(`${API}/history/chat/save`, payload);

      // Expect the saved object back (with id)
      if (data && data.id) {
        const newSession: ChatSession = {
          id: data.id,
          title: data.title || title,
          modelType: data.modelType || modelType,
          createdAt: data.createdAt,
          messages,
        };
        setChatHistory((prev) => [newSession, ...prev]);
        setActiveSessionId(data.id);
      }

      // alert("Chat saved successfully.");
    } catch (e) {
      console.error("Error saving chat:", e);
      alert("Failed to save chat. Check backend /history/chat/save.");
    } finally {
      setSavingChat(false);
    }
  };

  // ---------------- Load Chat from History ----------------
  const loadSession = (session: ChatSession) => {
    setMessages(session.messages || []);
    setActiveSessionId(session.id);
  };

  // ---------------- Quick Inserts ----------------
  const handleSuggestionClick = (q: string) => {
    setInput(q);
  };

  const handleTopicClick = (topic: string) => {
    setInput(topic);
  };

  return (
    <>
      <SignedIn>
        <main className="p-8 max-w-6xl mx-auto text-gray-900 dark:text-gray-100">
          {/* HEADER */}
          <header className="flex justify-between mb-6 items-center">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">
                Career Q&A Chat
              </h1>
              <p className="text-xs md:text-sm opacity-70 mt-1">
                Ask anything about jobs, skills, learning paths, or career
                strategy. Choose your AI mode and get guidance in a
                conversational style.
              </p>
            </div>
            <ThemeToggle />
          </header>

          {/* MAIN LAYOUT */}
          <div className="grid grid-cols-1 md:grid-cols-[2fr,1fr] gap-6">
            {/* LEFT: CHAT PANEL */}
            <section className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-indigo-200/40 dark:border-indigo-500/30 overflow-hidden flex flex-col">
              {/* Top bar - model selector + save */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-indigo-50/80 via-white to-blue-50/80 dark:from-indigo-950/60 dark:via-slate-950 dark:to-slate-900">
                <div className="flex items-center gap-2 text-xs md:text-sm">
                  <span className="font-semibold uppercase tracking-wide text-[10px] md:text-xs">
                    AI Mode:
                  </span>
                  <div className="flex rounded-full bg-gray-100 dark:bg-gray-800 p-1 text-xs">
                    <button
                      onClick={() => setModelType("normal")}
                      className={`px-3 py-1 rounded-full transition ${
                        modelType === "normal"
                          ? "bg-blue-600 text-white shadow-sm"
                          : "text-gray-700 dark:text-gray-200"
                      }`}
                    >
                      Normal
                    </button>
                    <button
                      onClick={() => setModelType("expert")}
                      className={`px-3 py-1 rounded-full transition ${
                        modelType === "expert"
                          ? "bg-purple-600 text-white shadow-sm"
                          : "text-gray-700 dark:text-gray-200"
                      }`}
                    >
                      Expert
                    </button>
                    <button
                      onClick={() => setModelType("hr")}
                      className={`px-3 py-1 rounded-full transition ${
                        modelType === "hr"
                          ? "bg-emerald-600 text-white shadow-sm"
                          : "text-gray-700 dark:text-gray-200"
                      }`}
                    >
                      HR Focus
                    </button>
                  </div>
                </div>

                <button
                  onClick={saveCurrentChat}
                  disabled={savingChat || messages.length === 0}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs md:text-sm bg-emerald-600 disabled:bg-emerald-400 text-white shadow hover:shadow-md transition"
                >
                  {savingChat && (
                    <span className="inline-block w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  )}
                  <span>Save Chat</span>
                </button>
              </div>

              {/* Suggested questions chips */}
              <div className="px-4 pt-3 pb-2 bg-gray-50 dark:bg-gray-950/60 border-b border-gray-200 dark:border-gray-800">
                <p className="text-[11px] md:text-xs mb-2 opacity-70">
                  Try a quick question:
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => handleSuggestionClick(q)}
                      className="text-[11px] md:text-xs px-3 py-1 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-blue-900/40 transition"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat messages area */}
              <div className="flex-1 px-4 py-4 space-y-3 overflow-y-auto bg-gradient-to-b from-slate-50 via-white to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
                {messages.length === 0 && !loading && (
                  <div className="h-full flex items-center justify-center text-center text-xs md:text-sm opacity-70">
                    <div>
                      <p>
                        Start the conversation with a question about your
                        career.
                      </p>
                      <p className="mt-1">
                        Example:{" "}
                        <span className="italic">
                          “How should I prepare for SDE roles at product-based
                          companies?”
                        </span>
                      </p>
                    </div>
                  </div>
                )}

                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-2 md:gap-3 ${
                      msg.sender === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    {msg.sender === "bot" && (
                      <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs md:text-sm shrink-0 shadow">
                        AI
                      </div>
                    )}

                    <div
                      className={`max-w-[78%] md:max-w-[75%] p-3 md:p-3.5 rounded-2xl text-xs md:text-sm shadow-sm transition-transform duration-200 ${
                        msg.sender === "user"
                          ? "bg-blue-600 text-white rounded-br-sm hover:-translate-y-0.5"
                          : "bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-bl-sm border border-gray-100 dark:border-gray-700 hover:-translate-y-0.5"
                      }`}
                    >
                      {msg.text}
                    </div>

                    {msg.sender === "user" && (
                      <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-gray-800 dark:bg-gray-100 flex items-center justify-center text-white dark:text-gray-900 text-xs md:text-sm shrink-0 shadow">
                        U
                      </div>
                    )}
                  </div>
                ))}

                {loading && (
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-2">
                    <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs md:text-sm shrink-0 shadow">
                      AI
                    </div>
                    <div className="px-3 py-2 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 text-[11px] md:text-xs flex items-center gap-2">
                      <span>Thinking</span>
                      <span className="flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.2s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.2s]" />
                      </span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input area */}
              <div className="border-t border-gray-200 dark:border-gray-800 px-4 py-3 bg-white dark:bg-gray-900">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleRecording}
                    className={`w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center border text-xs md:text-sm transition ${
                      isRecording
                        ? "bg-red-500 text-white border-red-500 animate-pulse"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-100 border-gray-300 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700"
                    }`}
                    title="Voice input"
                  >
                    🎙
                  </button>

                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage();
                      }
                    }}
                    className="flex-1 px-3 py-2 text-xs md:text-sm border rounded-lg dark:bg-gray-900 dark:text-gray-100 border-gray-300 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Ask about skills, roadmaps, resume improvements, or interview prep..."
                  />

                  <button
                    type="button"
                    onClick={() => sendMessage()}
                    disabled={loading || !input.trim()}
                    className="px-4 py-2 text-xs md:text-sm rounded-lg bg-blue-600 disabled:bg-blue-400 text-white shadow hover:shadow-md transition flex items-center gap-1"
                  >
                    {loading ? (
                      <span className="inline-block w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      "Send"
                    )}
                  </button>
                </div>

                <p className="mt-1 text-[10px] md:text-[11px] opacity-60">
                  Press <span className="font-semibold">Enter</span> to send,{" "}
                  <span className="font-semibold">Shift + Enter</span> for new
                  line.
                </p>
              </div>
            </section>

            {/* RIGHT: SIDEBAR */}
            <aside className="space-y-4">
              {/* Knowledge Topics */}

              {/* Chat History */}
              <div className="bg-white dark:bg-gray-900 rounded-2xl shadow border border-gray-200 dark:border-gray-800 p-4 max-h-[320px] flex flex-col">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold">Saved Chats</h3>
                  {loadingHistory && (
                    <span className="text-[10px] text-gray-500 dark:text-gray-400">
                      Loading...
                    </span>
                  )}
                </div>

                {chatHistory.length === 0 ? (
                  <p className="text-[11px] opacity-70">
                    Saved chats will appear here after you click{" "}
                    <span className="font-semibold">Save Chat</span>.
                  </p>
                ) : (
                  <div className="space-y-1 overflow-y-auto text-[11px] md:text-xs">
                    {chatHistory.map((session) => (
                      <button
                        key={session.id}
                        onClick={() => loadSession(session)}
                        className={`w-full text-left px-3 py-2 rounded-lg border transition ${
                          activeSessionId === session.id
                            ? "bg-indigo-50 dark:bg-indigo-900/40 border-indigo-400 dark:border-indigo-500"
                            : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700"
                        }`}
                      >
                        <div className="font-semibold line-clamp-1">
                          {session.title}
                        </div>
                        {session.modelType && (
                          <div className="text-[10px] opacity-70 mt-0.5">
                            Mode: {session.modelType}
                          </div>
                        )}
                        {session.createdAt && (
                          <div className="text-[10px] opacity-60 mt-0.5">
                            {new Date(session.createdAt).toLocaleString()}
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </div>
        </main>
      </SignedIn>
      <SignedOut>
        <RedirectToSignIn />
      </SignedOut>
    </>
  );
}
