"use client";

import { useState } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import ThemeToggle from "@/components/ThemeToggle";
import { SignedIn, SignedOut, RedirectToSignIn } from "@clerk/nextjs";
const API = process.env.NEXT_PUBLIC_BACKEND_URL;

type Mode = "standard" | "professional" | "ats" | "beginner" | "senior";

function cleanText(input: string | undefined | null): string {
  if (!input) return "";
  return input
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/[_#`]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default function ResumeImproverPage() {
  const [file, setFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [jdText, setJdText] = useState("");

  const [mode, setMode] = useState<Mode>("standard");

  const [atsScore, setAtsScore] = useState<number | null>(null);
  const [weakAreas, setWeakAreas] = useState<string[]>([]);
  const [updatedResume, setUpdatedResume] = useState("");
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    const form = new FormData();
    form.append("file", selectedFile);

    try {
      const { data } = await axios.post(`${API}/extract-text`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (data.text) {
        setResumeText(data.text);
      } else {
        alert("Could not extract text from file.");
      }
    } catch (err) {
      console.error(err);
      alert("Text extraction failed.");
    }
  };

  const improveResume = async () => {
    if (!resumeText.trim()) {
      alert("Please upload or paste your resume.");
      return;
    }

    setLoading(true);
    setAtsScore(null);
    setWeakAreas([]);
    setUpdatedResume("");
    setAiSuggestions([]);

    try {
      const { data } = await axios.post(`${API}/resume-improver/`, {
        resumeText,
        jobDescription: jdText,
        mode,
      });

      setAtsScore(data.atsScore || null);
      setWeakAreas(data.weakAreas || []);
      setAiSuggestions(data.suggestions || []);

      const cleaned = cleanText(data.updatedResume);
      setUpdatedResume(cleaned || "");
    } catch (e) {
      console.error("Improver error:", e);
      alert("Resume improver backend failed.");
    }

    setLoading(false);
  };

  const downloadPDF = () => {
    const doc = new jsPDF();
    let y = 10;
    const lineHeight = 6;
    const maxWidth = 180;

    const addTitle = (t: string) => {
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(t, 10, y);
      y += 8;
    };

    const addTextBlock = (txt: string) => {
      const lines = doc.splitTextToSize(txt, maxWidth);
      lines.forEach((line: string) => {
        if (y > 280) {
          doc.addPage();
          y = 10;
        }
        doc.text(line, 10, y);
        y += lineHeight;
      });
      y += 2;
    };

    doc.setFontSize(14);
    doc.text("Career Compass - AI Resume Upgrade", 10, y);
    y += 10;

    if (atsScore !== null) {
      addTitle("ATS Score");
      addTextBlock(`${atsScore}/100`);
    }

    if (weakAreas.length > 0) {
      addTitle("Weak Areas Detected");
      weakAreas.forEach((w, i) => addTextBlock(`${i + 1}. ${w}`));
    }

    addTitle("Improved Resume");
    addTextBlock(updatedResume || resumeText);

    if (aiSuggestions.length > 0) {
      addTitle("AI Suggestions");
      aiSuggestions.forEach((s, i) => addTextBlock(`${i + 1}. ${s}`));
    }

    doc.save("improved_resume.pdf");
  };

  return (
    <>
      <SignedIn>
        <main className="relative min-h-screen overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
          {/* floating glow blobs */}
          <div className="pointer-events-none absolute -top-40 -right-32 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 -left-32 h-80 w-80 rounded-full bg-fuchsia-500/20 blur-3xl" />

          <div className="relative z-10 max-w-7xl mx-auto p-6">
            {/* HEADER */}
            <header className="flex items-center justify-between mb-10">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-sky-400 via-indigo-400 to-fuchsia-400 bg-clip-text text-transparent">
                  AI Resume Improver
                </h1>
                <p className="mt-1 text-xs md:text-sm text-slate-300/80">
                  Upload + Analyze + Improve with ATS, Weak Areas, Rewrite, PDF
                  Export
                </p>
              </div>

              <ThemeToggle />
            </header>

            {/* 2 PANEL INPUT SECTION */}
            <div className="grid md:grid-cols-2 gap-8 mt-4">
              {/* LEFT PANEL */}
              <div className="rounded-2xl border border-slate-700 bg-slate-900/70 backdrop-blur-xl shadow-xl p-6">
                <h2 className="text-sm font-semibold text-sky-300">
                  Upload or Paste Resume
                </h2>

                {/* Upload */}
                <div
                  onClick={() =>
                    document.getElementById("resumeInput")?.click()
                  }
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) handleFileSelect(f);
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  className="mt-3 border border-slate-600 border-dashed rounded-xl p-6 text-center cursor-pointer bg-slate-950/50 hover:bg-slate-800/30 transition"
                >
                  <p className="text-xs opacity-80">
                    Drag & drop or{" "}
                    <span className="text-sky-300 font-semibold">
                      click to upload
                    </span>
                  </p>
                  {file && (
                    <p className="text-[10px] mt-2 text-emerald-400">
                      {file.name}
                    </p>
                  )}
                </div>

                <input
                  id="resumeInput"
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileSelect(f);
                  }}
                />

                {/* Paste Resume */}
                <label className="font-semibold mt-6 block text-xs text-indigo-300">
                  Paste Resume Text
                </label>
                <textarea
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  className="w-full mt-2 rounded-xl border border-slate-700 bg-slate-950/70 p-3 text-xs h-40"
                />
              </div>

              {/* RIGHT PANEL */}
              <div className="rounded-2xl border border-slate-700 bg-slate-900/70 backdrop-blur-xl shadow-xl p-6">
                <h2 className="text-sm font-semibold text-indigo-300">
                  Job Description + Mode
                </h2>

                <label className="text-xs text-slate-300">
                  Paste Job Description
                </label>
                <textarea
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  className="w-full mt-2 rounded-xl border border-slate-700 bg-slate-950/70 p-3 text-xs h-40"
                />

                <label className="font-semibold block mt-5 text-xs text-slate-300">
                  Mode / Tone
                </label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as Mode)}
                  className="mt-2 w-full px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs"
                >
                  <option value="standard">Standard</option>
                  <option value="professional">Professional</option>
                  <option value="ats">ATS-Focused</option>
                  <option value="beginner">Beginner Friendly</option>
                  <option value="senior">Senior Developer</option>
                </select>

                <button
                  onClick={improveResume}
                  disabled={loading}
                  className="mt-5 w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 py-3 text-xs font-semibold shadow-lg hover:from-sky-400 hover:to-indigo-400 transition disabled:opacity-60"
                >
                  {loading && (
                    <span className="h-3 w-3 border-2 border-white border-t-transparent animate-spin rounded-full"></span>
                  )}
                  {loading ? "Analyzing…" : "Analyze & Rewrite"}
                </button>

                {loading && (
                  <p className="mt-2 text-[10px] text-slate-400">
                    Computing ATS score, weak areas & rewriting…
                  </p>
                )}
              </div>
            </div>

            {/* RESULTS */}
            {(atsScore !== null ||
              weakAreas.length > 0 ||
              updatedResume ||
              aiSuggestions.length > 0) && (
              <section className="mt-12 rounded-2xl border border-slate-700 bg-slate-900/80 backdrop-blur-xl shadow-2xl p-8 space-y-8">
                {/* ATS SCORE */}
                {atsScore !== null && (
                  <div>
                    <h3 className="text-sm font-semibold text-sky-300">
                      ATS Score
                    </h3>
                    <p className="text-sm mt-1">{atsScore}/100</p>

                    <div className="w-full h-2 mt-2 rounded bg-slate-800">
                      <div
                        className="h-2 rounded bg-gradient-to-r from-sky-400 to-indigo-500 transition-all"
                        style={{ width: `${atsScore}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Weak Areas */}
                {weakAreas.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-fuchsia-300">
                      Weak Areas Detected
                    </h3>
                    <ul className="mt-2 space-y-1 text-xs text-slate-300">
                      {weakAreas.map((w, i) => (
                        <li key={i}>• {w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Updated Resume */}
                {updatedResume && (
                  <div>
                    <h3 className="text-sm font-semibold text-indigo-300">
                      Improved Resume (AI)
                    </h3>
                    <textarea
                      value={updatedResume}
                      readOnly
                      className="mt-3 w-full rounded-xl bg-slate-950 p-4 text-xs min-h-[250px] border border-slate-700 font-mono"
                    />
                  </div>
                )}

                {/* Suggestions */}
                {aiSuggestions.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-sky-300">
                      AI Suggestions
                    </h3>
                    <ul className="mt-2 space-y-1 text-xs text-slate-300">
                      {aiSuggestions.map((s, i) => (
                        <li key={i}>• {s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* DOWNLOAD PDF */}
                <button
                  onClick={downloadPDF}
                  className="mt-4 px-6 py-3 rounded-xl bg-emerald-500/90 hover:bg-emerald-400 transition text-xs font-semibold shadow-lg"
                >
                  Download Updated Resume (PDF)
                </button>
              </section>
            )}
          </div>
        </main>
      </SignedIn>
      <SignedOut>
        <RedirectToSignIn />
      </SignedOut>
    </>
  );
}
