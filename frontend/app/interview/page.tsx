// frontend/app/interview/page.tsx
"use client";

import axios from "axios";
import { useEffect, useRef, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";
import { SignedIn, SignedOut, RedirectToSignIn } from "@clerk/nextjs";
const API = process.env.NEXT_PUBLIC_BACKEND_URL;

type Difficulty = "basic" | "intermediate" | "senior";

interface QuestionSets {
  technical: string[];
  hr: string[];
  behavioral: string[];
  scenario: string[];
}

interface Evaluation {
  score: number;
  analysis: string;
  improvements: string[];
  idealAnswer?: string;
}

interface InterviewResult {
  question: string;
  answer: string;
  evaluation: Evaluation;
  createdAt: string;
}

type CategoryKey = "technical" | "hr" | "behavioral" | "scenario";

export default function InterviewPage() {
  const [role, setRole] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("basic");

  const [questions, setQuestions] = useState<QuestionSets | null>(null);

  // flashcard state
  const [currentCategory, setCurrentCategory] =
    useState<CategoryKey>("technical");
  const [currentIndex, setCurrentIndex] = useState(0);

  const [selectedQuestion, setSelectedQuestion] = useState("");
  const [answer, setAnswer] = useState("");

  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [history, setHistory] = useState<InterviewResult[]>([]);

  const [loadingQ, setLoadingQ] = useState(false);
  const [loadingEval, setLoadingEval] = useState(false);

  // voice / speech-to-text
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<any>(null);

  // -----------------------------
  // Init speech recognition (browser only)
  // -----------------------------
  useEffect(() => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onresult = (event: any) => {
        let finalTranscript = "";
        for (let i = 0; i < event.results.length; i += 1) {
          const res = event.results[i];
          if (res.isFinal) {
            finalTranscript += res[0].transcript + " ";
          }
        }
        if (finalTranscript.trim().length > 0) {
          setAnswer((prev) =>
            prev ? `${prev} ${finalTranscript.trim()}` : finalTranscript.trim()
          );
        }
      };

      recognition.onerror = (e: any) => {
        console.error("Speech recognition error:", e);
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      setSpeechSupported(true);
    }
  }, []);

  const startRecording = () => {
    if (!speechSupported || !recognitionRef.current) {
      alert("Speech recognition not supported in this browser.");
      return;
    }
    setIsRecording(true);
    try {
      recognitionRef.current.start();
    } catch (e) {
      console.error(e);
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (!recognitionRef.current) return;
    try {
      recognitionRef.current.stop();
    } catch (e) {
      console.error(e);
    }
  };

  // -----------------------------
  // Get Questions (AI)
  // -----------------------------
  const generateQuestions = async () => {
    if (!role.trim()) {
      alert("Enter a role first.");
      return;
    }

    setLoadingQ(true);
    setQuestions(null);
    setSelectedQuestion("");
    setAnswer("");
    setEvaluation(null);
    setHistory([]);

    try {
      const res = await axios.post(`${API}/interview/generate-questions`, {
        role,
        difficulty,
      });

      const data: QuestionSets = {
        technical: res.data.technical || [],
        hr: res.data.hr || [],
        behavioral: res.data.behavioral || [],
        scenario: res.data.scenario || [],
      };

      setQuestions(data);

      // set first question as selected if exists
      const first =
        data.technical[0] ||
        data.hr[0] ||
        data.behavioral[0] ||
        data.scenario[0] ||
        "";
      if (first) {
        setSelectedQuestion(first);
        setCurrentCategory("technical");
        setCurrentIndex(0);
      }
    } catch (e) {
      console.error("Q error:", e);
      alert("AI error generating questions. Check backend logs.");
    }

    setLoadingQ(false);
  };

  const getCurrentQuestion = (): string => {
    if (!questions) return "";
    const list = questions[currentCategory] || [];
    return list[currentIndex] || "";
  };

  const goToNext = () => {
    if (!questions) return;
    const list = questions[currentCategory] || [];
    if (list.length === 0) return;
    const nextIndex = (currentIndex + 1) % list.length;
    setCurrentIndex(nextIndex);
    setSelectedQuestion(list[nextIndex]);
    setAnswer("");
    setEvaluation(null);
  };

  const goToPrev = () => {
    if (!questions) return;
    const list = questions[currentCategory] || [];
    if (list.length === 0) return;
    const prevIndex = (currentIndex - 1 + list.length) % list.length;
    setCurrentIndex(prevIndex);
    setSelectedQuestion(list[prevIndex]);
    setAnswer("");
    setEvaluation(null);
  };

  // -----------------------------
  // Evaluate Answer
  // -----------------------------
  const evaluate = async () => {
    if (!selectedQuestion || !answer.trim()) {
      alert("Select a question and provide an answer (or record one).");
      return;
    }

    setLoadingEval(true);
    setEvaluation(null);

    try {
      const res = await axios.post(`${API}/interview/evaluate-answer`, {
        question: selectedQuestion,
        answer,
      });

      const evalObj: Evaluation = {
        score: res.data.score ?? 0,
        analysis: res.data.analysis ?? "No analysis.",
        improvements: Array.isArray(res.data.improvements)
          ? res.data.improvements
          : ["No specific improvements."],
        idealAnswer: res.data.idealAnswer ?? "",
      };

      setEvaluation(evalObj);
      setHistory((prev) => [
        ...prev,
        {
          question: selectedQuestion,
          answer,
          evaluation: evalObj,
          createdAt: new Date().toLocaleString(),
        },
      ]);
    } catch (e) {
      console.error("Eval error:", e);
      alert("AI evaluator failed. Please try again.");
    }

    setLoadingEval(false);
  };

  // -----------------------------
  // Render
  // -----------------------------
  const currentQuestion = getCurrentQuestion();

  return (
    <>
      <SignedIn>
        <main className="p-8 max-w-6xl mx-auto text-gray-900 dark:text-gray-100">
          <header className="flex justify-between mb-6 items-center">
            <h1 className="text-2xl font-bold">AI Interview Coach</h1>
            <ThemeToggle />
          </header>

          {/* ROLE + DIFFICULTY */}
          <section className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow mb-6">
            <div className="grid md:grid-cols-3 gap-4 items-end">
              <div className="md:col-span-2">
                <label className="font-semibold text-sm">Target Role</label>
                <input
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Frontend Developer, DevOps Engineer, Data Scientist"
                  className="w-full p-3 mt-2 border rounded bg-gray-100 dark:bg-gray-900 text-sm"
                />
              </div>

              <div>
                <label className="font-semibold text-sm">
                  Difficulty Level
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                  className="w-full p-3 mt-2 border rounded bg-gray-100 dark:bg-gray-900 text-sm"
                >
                  <option value="basic">Basic / Junior</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="senior">Senior / Advanced</option>
                </select>
              </div>
            </div>

            <button
              onClick={generateQuestions}
              className="mt-4 px-6 py-2 bg-blue-600 text-white rounded text-sm flex items-center gap-2"
              disabled={loadingQ}
            >
              {loadingQ && (
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              {loadingQ ? "Generating Questions..." : "Generate Question Set"}
            </button>

            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              You’ll get technical, HR, behavioral (STAR), and scenario
              questions. Use flashcard controls to practice one by one.
            </p>
          </section>

          {/* FLASHCARD + ANSWER AREA */}
          {questions && (
            <section className="grid md:grid-cols-2 gap-6 mb-8">
              {/* Flashcard pane */}
              <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow">
                <div className="flex justify-between items-center mb-3">
                  <h2 className="text-lg font-semibold">Flashcard Mode</h2>
                  <span className="text-xs opacity-70">
                    Category:{" "}
                    <strong className="capitalize">{currentCategory}</strong>
                  </span>
                </div>

                <div className="flex gap-2 mb-3">
                  {(
                    [
                      "technical",
                      "hr",
                      "behavioral",
                      "scenario",
                    ] as CategoryKey[]
                  ).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => {
                        setCurrentCategory(cat);
                        setCurrentIndex(0);
                        if (questions[cat]?.[0]) {
                          setSelectedQuestion(questions[cat][0]);
                          setAnswer("");
                          setEvaluation(null);
                        }
                      }}
                      className={`px-3 py-1 rounded text-xs capitalize ${
                        currentCategory === cat
                          ? "bg-blue-600 text-white"
                          : "bg-gray-200 dark:bg-gray-700"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-900 min-h-[120px] flex items-center">
                  <p className="text-sm">
                    {currentQuestion ||
                      "No questions generated for this category."}
                  </p>
                </div>

                <div className="flex justify-between mt-4">
                  <button
                    onClick={goToPrev}
                    className="px-3 py-1 rounded bg-gray-200 dark:bg-gray-700 text-xs"
                  >
                    Previous
                  </button>
                  <button
                    onClick={goToNext}
                    className="px-3 py-1 rounded bg-gray-200 dark:bg-gray-700 text-xs"
                  >
                    Next
                  </button>
                </div>

                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  Tap through questions like flashcards. When you’re ready,
                  answer using voice or text, then run AI evaluation.
                </p>
              </div>

              {/* Answer + Voice pane */}
              <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow">
                <h2 className="font-semibold text-sm mb-2">Your Answer</h2>

                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  className="w-full min-h-[140px] p-3 border rounded bg-gray-100 dark:bg-gray-900 text-sm"
                  placeholder="Speak or type your answer here..."
                />

                <div className="flex flex-wrap gap-2 mt-3">
                  <button
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`px-4 py-2 rounded text-sm flex items-center gap-2 ${
                      isRecording
                        ? "bg-red-600 text-white"
                        : "bg-purple-600 text-white"
                    }`}
                    disabled={!speechSupported}
                  >
                    {isRecording ? "Stop Recording" : "Record Answer (Voice)"}
                  </button>

                  <button
                    onClick={evaluate}
                    className="px-4 py-2 rounded bg-green-600 text-white text-sm flex items-center gap-2"
                    disabled={loadingEval}
                  >
                    {loadingEval && (
                      <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    )}
                    {loadingEval ? "Evaluating..." : "Evaluate Answer"}
                  </button>
                </div>

                {!speechSupported && (
                  <p className="mt-2 text-xs text-red-400">
                    Voice input not supported in this browser. Try latest Chrome
                    or Edge, or type the answer manually.
                  </p>
                )}
              </div>
            </section>
          )}

          {/* Evaluation section */}
          {evaluation && (
            <section className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow mb-8">
              <h2 className="text-lg font-bold mb-2">AI Evaluation</h2>

              <p className="text-sm mb-2">
                <span className="font-semibold">Score: </span>
                {evaluation.score}/100
              </p>

              <div className="w-full h-2 rounded bg-gray-200 dark:bg-gray-700 mb-3">
                <div
                  className="h-2 rounded bg-emerald-500"
                  style={{
                    width: `${Math.min(100, Math.max(0, evaluation.score))}%`,
                  }}
                />
              </div>

              <h3 className="font-semibold text-sm mt-3">Analysis</h3>
              <p className="text-sm opacity-90 mt-1">{evaluation.analysis}</p>

              <h3 className="font-semibold text-sm mt-4">
                Suggested Improvements
              </h3>
              <ul className="list-disc list-inside text-sm opacity-90 mt-1 space-y-1">
                {evaluation.improvements.map((item: string, idx: number) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>

              {evaluation.idealAnswer && evaluation.idealAnswer.trim() && (
                <>
                  <h3 className="font-semibold text-sm mt-4">
                    Strong Sample Answer (Reference)
                  </h3>
                  <p className="text-sm opacity-90 mt-1 whitespace-pre-line">
                    {evaluation.idealAnswer}
                  </p>
                </>
              )}
            </section>
          )}

          {/* Interview Summary / History */}
          {history.length > 0 && (
            <section className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow">
              <h2 className="text-lg font-bold mb-3">
                Interview Session Summary
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                Completed answers: {history.length}. Review what you said, the
                model answer, and the feedback to improve before real
                interviews.
              </p>

              <div className="space-y-4 max-h-[320px] overflow-y-auto pr-2">
                {history.map((item, idx) => (
                  <div
                    key={idx}
                    className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-sm"
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs opacity-60">
                        #{idx + 1} • {item.createdAt}
                      </span>
                      <span className="text-xs font-semibold">
                        Score: {item.evaluation.score}/100
                      </span>
                    </div>

                    <p className="font-semibold mb-1">Question</p>
                    <p className="opacity-90 mb-2">{item.question}</p>

                    <p className="font-semibold mb-1">Your Answer</p>
                    <p className="opacity-90 mb-2 whitespace-pre-line">
                      {item.answer}
                    </p>

                    {item.evaluation.idealAnswer && (
                      <>
                        <p className="font-semibold mb-1">
                          Suggested Strong Answer
                        </p>
                        <p className="opacity-90 mb-2 whitespace-pre-line">
                          {item.evaluation.idealAnswer}
                        </p>
                      </>
                    )}

                    <p className="font-semibold mb-1">Key Improvements</p>
                    <ul className="list-disc list-inside opacity-90 space-y-1">
                      {item.evaluation.improvements.map(
                        (imp: string, iImp: number) => (
                          <li key={iImp}>{imp}</li>
                        )
                      )}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      </SignedIn>
      <SignedOut>
        <RedirectToSignIn />
      </SignedOut>
    </>
  );
}
