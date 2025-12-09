"use client";

import { useState } from "react";
import axios from "axios";
import ThemeToggle from "@/components/ThemeToggle";
import { SignedIn, SignedOut, RedirectToSignIn } from "@clerk/nextjs";

export default function CoverLetterGenerator() {
  const API = process.env.NEXT_PUBLIC_BACKEND_URL;

  const [resumeText, setResumeText] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const [jdText, setJdText] = useState("");
  const [mode, setMode] = useState("formal");

  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);

  // Upload & extract
  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    const form = new FormData();
    form.append("file", selectedFile);

    try {
      const { data } = await axios.post(`${API}/extract-text`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (data.text) setResumeText(data.text);
      else alert("Unable to extract text");
    } catch (e) {
      console.error(e);
      alert("Extraction failed.");
    }
  };

  // Generate Cover Letter
  const generateCover = async () => {
    if (!resumeText.trim() || !jdText.trim()) {
      alert("Provide both resume and job description.");
      return;
    }

    setLoading(true);
    setOutput("");

    try {
      const res = await axios.post(`${API}/api/cover-letter`, {
        resumeText,
        jobDescription: jdText,
        mode,
      });

      setOutput(res.data.coverLetter);
    } catch (e) {
      console.error(e);
      alert("AI generation failed.");
    }

    setLoading(false);
  };

  const copyText = () => {
    navigator.clipboard.writeText(output);
  };

  return (
    <>
      <SignedIn>
        <main className="relative min-h-screen overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
          {/* Floating neon blobs */}
          <div className="pointer-events-none absolute -top-40 -right-20 h-96 w-96 rounded-full bg-sky-500/30 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 -left-32 h-96 w-96 rounded-full bg-fuchsia-500/20 blur-3xl" />

          <div className="relative z-10 max-w-7xl mx-auto p-6">
            {/* Header */}
            <header className="flex justify-between items-center mb-10">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-sky-400 via-indigo-400 to-fuchsia-400 bg-clip-text text-transparent">
                  AI Cover Letter Generator
                </h1>
                <p className="mt-1 text-xs md:text-sm text-slate-300/80">
                  Convert Resume + Job Description → Professional Cover Letter
                </p>
              </div>
              <ThemeToggle />
            </header>

            {/* INPUT GRID */}
            <div className="grid md:grid-cols-2 gap-8 mt-4">
              {/* LEFT PANEL — Upload Resume */}
              <div className="rounded-2xl border border-slate-700 bg-slate-900/70 backdrop-blur-xl shadow-xl p-6">
                <h2 className="text-sm font-semibold text-sky-300">
                  Upload / Paste Resume
                </h2>

                {/* Upload Box */}
                <div
                  onClick={() => document.getElementById("fileInput")?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) handleFileSelect(f);
                  }}
                  className="mt-3 border border-slate-600 border-dashed rounded-xl p-6 text-center cursor-pointer bg-slate-950/50 hover:bg-slate-800/30 transition"
                >
                  <p className="text-xs opacity-80">
                    Drag & drop or{" "}
                    <span className="font-semibold text-sky-300">
                      click to upload
                    </span>
                  </p>
                  {file && (
                    <p className="text-[10px] mt-2 text-emerald-400">
                      {file.name}
                    </p>
                  )}
                </div>

                {/* Hidden Input */}
                <input
                  id="fileInput"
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
                  Or Paste Resume Text
                </label>

                <textarea
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  className="w-full mt-2 rounded-xl border border-slate-700 bg-slate-950/70 p-3 text-xs h-40"
                />
              </div>

              {/* RIGHT PANEL — JD & Style */}
              <div className="rounded-2xl border border-slate-700 bg-slate-900/70 backdrop-blur-xl shadow-xl p-6">
                <h2 className="text-sm font-semibold text-indigo-300">
                  Job Description + Style
                </h2>

                <label className="text-xs text-slate-300 block mt-2">
                  Paste Job Description
                </label>

                <textarea
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  className="w-full mt-2 rounded-xl border border-slate-700 bg-slate-950/70 p-3 text-xs h-40"
                />

                {/* Style Selector */}
                <label className="font-semibold mt-5 block text-xs text-slate-300">
                  Writing Style
                </label>

                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  className="w-full mt-2 px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs"
                >
                  <option value="formal">Formal Professional</option>
                  <option value="short">Short & Concise</option>
                  <option value="casual">Casual HR Style</option>
                  <option value="ats">AI-Proof / ATS-Friendly</option>
                </select>

                {/* Generate Button */}
                <button
                  onClick={generateCover}
                  disabled={loading}
                  className="mt-5 w-full py-3 text-xs font-semibold rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 shadow-lg flex items-center justify-center gap-2 transition disabled:opacity-60"
                >
                  {loading && (
                    <span className="h-3 w-3 border-2 border-white border-t-transparent animate-spin rounded-full"></span>
                  )}
                  {loading ? "Generating…" : "Generate Cover Letter"}
                </button>
              </div>
            </div>

            {/* OUTPUT SECTION */}
            {output && (
              <section className="mt-12 rounded-2xl border border-slate-700 bg-slate-900/80 backdrop-blur-xl shadow-2xl p-8 space-y-4">
                <h2 className="text-lg font-semibold text-sky-300">
                  Generated Cover Letter
                </h2>

                <pre className="whitespace-pre-wrap text-xs text-slate-200 bg-slate-950 p-4 rounded-xl border border-slate-700 min-h-[220px] overflow-auto">
                  {output}
                </pre>

                <button
                  onClick={copyText}
                  className="px-6 py-3 bg-emerald-500/90 hover:bg-emerald-400 transition rounded-xl text-xs font-semibold shadow-lg"
                >
                  Copy to Clipboard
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
