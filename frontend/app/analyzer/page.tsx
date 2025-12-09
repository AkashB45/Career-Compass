"use client";
import { SignedIn, SignedOut, RedirectToSignIn } from "@clerk/nextjs";
import { useState } from "react";
import axios from "axios";
import ThemeToggle from "@/components/ThemeToggle";
import jsPDF from "jspdf";
import { motion, AnimatePresence } from "framer-motion";

interface RoleSuggestion {
  role: string;
  match: number;
  reason: string;
}

interface JDKeyword {
  word: string;
  count: number;
  inResume: boolean;
}

export default function Analyzer() {
  const API = process.env.NEXT_PUBLIC_BACKEND_URL;

  const [resumeText, setResumeText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [jdText, setJdText] = useState("");

  const [result, setResult] = useState<any>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [roleSuggestions, setRoleSuggestions] = useState<RoleSuggestion[]>([]);
  const [jdKeywords, setJdKeywords] = useState<JDKeyword[]>([]);

  const [skillStrength, setSkillStrength] = useState<number | null>(null);
  const [atsScore, setAtsScore] = useState<number | null>(null);

  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [finalReady, setFinalReady] = useState(false);

  // ------------------------ Upload & Extract ------------------------
  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);

    const form = new FormData();
    form.append("file", selectedFile);

    try {
      const { data } = await axios.post(`${API}/extract-text`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (data.text) setResumeText(data.text);
      else alert("Unable to extract text from the uploaded file.");
    } catch (e) {
      console.error(e);
      alert("Failed to extract text. Please check backend /extract-text.");
    }
  };

  // ------------------------ JD Keyword Heatmap ------------------------
  const buildJDKeywords = (jd: string, resume: string): JDKeyword[] => {
    const STOPWORDS = new Set([
      "with",
      "this",
      "that",
      "will",
      "shall",
      "have",
      "has",
      "had",
      "from",
      "into",
      "about",
      "your",
      "our",
      "their",
      "other",
      "such",
      "including",
      "role",
      "roles",
      "job",
      "position",
      "positions",
      "employment",
      "applicants",
      "years",
      "year",
      "based",
      "where",
      "which",
      "been",
      "being",
      "also",
      "more",
      "most",
      "many",
      "should",
      "would",
      "could",
      "may",
      "might",
      "etc",
    ]);

    const sliced = jd.slice(0, 1200); // focus on the top of the JD
    const counts: Record<string, number> = {};

    const tokens = sliced
      .toLowerCase()
      .replace(/[^a-z0-9+#\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOPWORDS.has(w));

    tokens.forEach((w) => {
      counts[w] = (counts[w] || 0) + 1;
    });

    const sorted = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    const resumeLower = resume.toLowerCase();

    return sorted.map(([word, count]) => ({
      word,
      count,
      inResume: resumeLower.includes(word),
    }));
  };

  // ------------------------ Resume Section Feedback ------------------------
  const buildSectionFeedback = (resume: string, jd: string) => {
    const lower = resume.toLowerCase();
    const jdLower = jd.toLowerCase();

    const hasProjects = /project|built|developed|implemented|created/.test(
      lower
    );
    const hasExperience = /experience|internship|worked|role|position/.test(
      lower
    );
    const hasSkills = /skills|tech stack|technologies|proficient/.test(lower);
    const hasEducation = /education|b\.?tech|btech|b\.e|degree|university/.test(
      lower
    );

    const jdWantsCloud = /aws|azure|gcp|cloud/.test(jdLower);
    const jdWantsBackend = /backend|api|node|java|spring|django|flask/.test(
      jdLower
    );
    const jdWantsFrontend = /frontend|react|angular|vue|ui/.test(jdLower);
    const jdWantsML =
      /data science|ml|machine learning|pytorch|tensorflow/.test(jdLower);

    const improvements: string[] = [];

    if (!hasProjects) {
      improvements.push(
        "Add a 'Projects' section with 2–3 bullet points for your best work, including tech stack and impact."
      );
    }
    if (!hasExperience) {
      improvements.push(
        "If you have any internships, freelance work, or major college roles, highlight them under an 'Experience' section."
      );
    }
    if (!hasSkills) {
      improvements.push(
        "Include a clear 'Skills' section listing languages, frameworks, tools, and platforms relevant to the job description."
      );
    }
    if (!hasEducation) {
      improvements.push(
        "Mention your degree, college, graduation year, and any key academic achievements under an 'Education' section."
      );
    }

    if (jdWantsCloud && !/aws|azure|gcp/.test(lower)) {
      improvements.push(
        "Since the JD emphasizes cloud, highlight any exposure to AWS, Azure, or GCP—even if it's coursework or mini-projects."
      );
    }
    if (jdWantsBackend && !/api|backend|node|spring|django|flask/.test(lower)) {
      improvements.push(
        "The JD calls for backend skills; add API/backend projects and mention databases, authentication, and performance aspects."
      );
    }
    if (jdWantsFrontend && !/react|angular|vue/.test(lower)) {
      improvements.push(
        "The JD expects frontend skills; list any React/Angular/Vue work and explain your UI experience clearly."
      );
    }
    if (
      jdWantsML &&
      !/machine learning|ml|data science|pytorch|tensorflow/.test(lower)
    ) {
      improvements.push(
        "The JD mentions ML/data; highlight any ML coursework, Kaggle practice, or ML-based academic projects you have done."
      );
    }

    if (improvements.length === 0) {
      improvements.push(
        "Your resume structure looks reasonably aligned. Focus on tightening bullet points with measurable impact and JD keywords."
      );
    }

    return improvements;
  };

  // ------------------------ Analyze ------------------------
  const analyze = async () => {
    if (!resumeText.trim() || !jdText.trim()) {
      alert("Please provide both resume and job description.");
      return;
    }

    setLoading(true);
    setAiLoading(true);
    setFinalReady(false);

    setResult(null);
    setAiSummary(null);
    setRoleSuggestions([]);
    setJdKeywords([]);
    setSkillStrength(null);
    setAtsScore(null);

    try {
      // 1) Backend analysis
      const { data } = await axios.post(`${API}/analyze/`, {
        resumeText,
        jobDescription: jdText,
      });

      setResult(data);

      // Skill Strength
      const totalSkills = data.matchedSkills.length + data.missingSkills.length;
      const strength =
        totalSkills > 0
          ? Math.round((data.matchedSkills.length / totalSkills) * 100)
          : 0;
      setSkillStrength(strength);

      // ATS Score (heuristic)
      let score = strength;
      if (/project|experience|internship|built|developed/i.test(resumeText)) {
        score += 5;
      }
      if (
        /aws|azure|gcp|docker|kubernetes|react|node|python|java|devops/i.test(
          resumeText
        )
      ) {
        score += 5;
      }
      score = Math.min(100, score);
      setAtsScore(score);

      // JD Keyword Heatmap
      setJdKeywords(buildJDKeywords(jdText, resumeText));

      // 2) AI Summary (Gemini)
      const ai = await axios.post(`${API}/ai-enhance`, {
        explanation: data.explanation,
        matched: data.matchedSkills,
        missing: data.missingSkills,
      });

      const cleaned = (ai.data.enhancedExplanation || "")
        .replace(/\*/g, "")
        .replace(/\s+/g, " ")
        .trim();

      setAiSummary(cleaned || data.explanation);

      // 3) AI Role suggestions
      const roles = await axios.post(`${API}/suggest-roles`, {
        resumeText,
        matchedSkills: data.matchedSkills,
      });

      const suggestions = Array.isArray(roles.data?.suggestions)
        ? roles.data.suggestions
        : [];

      setRoleSuggestions(suggestions);
      setFinalReady(true);
    } catch (err) {
      console.error(err);
      alert("Analysis / AI error. Please check backend logs.");
      setFinalReady(false);
    }

    setLoading(false);
    setAiLoading(false);
  };

  // ------------------------ PDF Download (text only) ------------------------
  const downloadPDF = () => {
    if (!result) return;

    const doc = new jsPDF();
    let y = 10;
    const lineHeight = 6;
    const maxWidth = 180;

    const sectionTitle = (title: string) => {
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(title, 10, y);
      y += lineHeight;
      doc.setFont("helvetica", "normal");
    };

    const addParagraph = (text: string) => {
      const lines = doc.splitTextToSize(text, maxWidth);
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

    const matchedCount = result.matchedSkills.length;
    const missingCount = result.missingSkills.length;
    const totalSkills = matchedCount + missingCount;

    // Title
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Career Compass - Job Match Report", 10, y);
    y += lineHeight + 2;

    // Overall Match
    sectionTitle("Overall Match");
    addParagraph(
      `Match Score: ${result.matchScore}/10 (${result.matchLabel}).`
    );
    if (skillStrength !== null) {
      addParagraph(`Skill Strength: ${skillStrength}/100.`);
    }
    if (atsScore !== null) {
      addParagraph(`ATS Resume Score: ${atsScore}/100.`);
    }
    if (totalSkills > 0) {
      addParagraph(
        `You match ${matchedCount} of ${totalSkills} extracted JD skills. Missing ${missingCount}.`
      );
    }

    // AI Summary
    if (aiSummary) {
      sectionTitle("AI Summary");
      addParagraph(aiSummary);
    }

    // Gap Analysis
    sectionTitle("Gap Analysis");
    if (totalSkills > 0) {
      const gapLine =
        missingCount > 0
          ? `You need to strengthen or highlight the following skills for this role: ${result.missingSkills.join(
              ", "
            )}.`
          : "You cover most of the important skills mentioned in the JD.";
      addParagraph(gapLine);
    } else {
      addParagraph(
        "This job description does not clearly list technical skills, so skill-based matching is approximate."
      );
    }

    // Actionable Steps (from section feedback)
    sectionTitle("Actionable Resume Improvements");
    const improvements = buildSectionFeedback(resumeText, jdText);
    improvements.forEach((step, idx) => {
      addParagraph(`${idx + 1}. ${step}`);
    });

    // JD Keywords
    if (jdKeywords.length > 0) {
      sectionTitle("JD Keyword Coverage");
      jdKeywords.forEach((k) => {
        addParagraph(
          `${k.word} - JD frequency: ${k.count}, in resume: ${
            k.inResume ? "yes" : "no"
          }`
        );
      });
    }

    // Roles
    if (roleSuggestions.length > 0) {
      sectionTitle("Other Suitable Roles");
      roleSuggestions.forEach((r) => {
        addParagraph(`${r.role} (${r.match}% match) - ${r.reason}`);
      });
    }

    doc.save("career_compass_report.pdf");
  };

  // ------------------------ Render ------------------------
  const improvementsForUI = result
    ? buildSectionFeedback(resumeText, jdText)
    : [];

  const matchedCount = result?.matchedSkills?.length || 0;
  const missingCount = result?.missingSkills?.length || 0;
  const totalSkills = matchedCount + missingCount;

  const hasSkillData = totalSkills > 0;

  return (
    <>
      <SignedIn>
        <main className="relative overflow-hidden">
          {/* Animated background blobs */}
          <div className="pointer-events-none fixed inset-0 -z-10">
            <div className="absolute -top-32 -right-32 w-80 h-80 bg-indigo-500/30 rounded-full blur-3xl animate-pulse" />
            <div className="absolute -bottom-40 -left-10 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-[pulse_5s_ease-in-out_infinite]" />
          </div>

          <div className="p-8 max-w-6xl mx-auto text-gray-900 dark:text-gray-100">
            <header className="flex justify-between mb-6 items-center">
              <motion.h1
                className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-indigo-400 via-blue-400 to-emerald-400 bg-clip-text text-transparent"
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.4 }}
              >
                Job Match Analyzer
              </motion.h1>
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.1 }}
              >
                <ThemeToggle />
              </motion.div>
            </header>

            {/* Subheading */}
            <motion.p
              className="mb-6 text-xs md:text-sm opacity-80"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              Upload your resume and paste a job description to get an
              AI-powered match score, skill gaps, ATS score, and tailored
              improvement tips.
            </motion.p>

            {/* Input Section */}
            <motion.div
              className="grid md:grid-cols-2 gap-6"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              {/* Resume side */}
              <motion.div
                className="bg-white/80 dark:bg-gray-900/70 backdrop-blur-md border border-white/10 dark:border-gray-700 rounded-xl p-5 shadow-lg shadow-indigo-500/10"
                whileHover={{ y: -2 }}
                transition={{ type: "spring", stiffness: 260, damping: 18 }}
              >
                <label className="font-semibold text-sm flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-500 text-xs">
                    1
                  </span>
                  Upload Resume (PDF format)
                </label>

                <motion.div
                  onClick={() => document.getElementById("fileInput")?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) handleFileSelect(f);
                  }}
                  className="mt-3 w-full border-2 border-dashed border-gray-400/60 dark:border-gray-600/70 rounded-lg p-6 text-center cursor-pointer bg-gradient-to-br from-white via-slate-50 to-indigo-50 dark:from-gray-900 dark:via-gray-900 dark:to-slate-900 hover:border-indigo-500/80 hover:shadow-[0_0_0_1px_rgba(129,140,248,0.5)] transition relative overflow-hidden"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(129,140,248,0.12),_transparent)]" />
                  <div className="relative">
                    <p className="text-sm opacity-80">
                      Drag & drop or{" "}
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                        click to upload
                      </span>
                    </p>
                    <p className="text-[11px] mt-1 opacity-60">
                      Supported: .pdf
                    </p>
                    {file && (
                      <motion.p
                        className="text-xs mt-3 text-emerald-500 truncate"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        📄 {file.name}
                      </motion.p>
                    )}
                  </div>
                </motion.div>

                <input
                  id="fileInput"
                  type="file"
                  className="hidden"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileSelect(f);
                  }}
                />

                <label className="font-semibold mt-6 block text-sm">
                  Or Paste Resume Text
                </label>
                <textarea
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  className="w-full p-3 mt-2 border border-gray-300 dark:border-gray-700 rounded-md min-h-[150px] bg-white dark:bg-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/70"
                  placeholder="Paste your full resume content here..."
                />
              </motion.div>

              {/* JD side */}
              <motion.div
                className="bg-white/80 dark:bg-gray-900/70 backdrop-blur-md border border-white/10 dark:border-gray-700 rounded-xl p-5 shadow-lg shadow-indigo-500/10"
                whileHover={{ y: -2 }}
                transition={{ type: "spring", stiffness: 260, damping: 18 }}
              >
                <label className="font-semibold text-sm flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-500/10 text-blue-500 text-xs">
                    2
                  </span>
                  Paste Job Description
                </label>
                <textarea
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  className="w-full p-3 mt-3 border border-gray-300 dark:border-gray-700 rounded-md min-h-[260px] bg-white dark:bg-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/70"
                  placeholder="Paste the exact job description here..."
                />
                <p className="mt-2 text-[11px] opacity-60">
                  Tip: Include the responsibilities and required qualifications
                  sections for better matching.
                </p>
              </motion.div>
            </motion.div>

            {/* Analyze Button */}
            <motion.div
              className="mt-5 flex items-center gap-3"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <motion.button
                onClick={analyze}
                disabled={loading}
                className="px-6 py-3 bg-gradient-to-r from-indigo-600 via-blue-600 to-emerald-500 disabled:from-indigo-400 disabled:via-blue-400 disabled:to-emerald-400 text-white rounded-full shadow-lg shadow-indigo-500/40 text-sm flex items-center gap-2 hover:shadow-indigo-400/60 hover:-translate-y-[1px] transition"
                whileHover={!loading ? { scale: 1.02 } : {}}
                whileTap={!loading ? { scale: 0.98 } : {}}
              >
                {loading && (
                  <span className="inline-block w-4 h-4 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                )}
                {loading ? "Analyzing..." : "Analyze Fit"}
              </motion.button>

              {loading && (
                <motion.p
                  className="text-xs text-gray-600 dark:text-gray-400"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  Analyzing resume, computing skill strength, ATS score, and AI
                  insights...
                </motion.p>
              )}

              {aiLoading && !loading && (
                <motion.div
                  className="flex items-center gap-2 text-xs text-indigo-500 dark:text-indigo-300"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500" />
                  </span>
                  Refining explanation with AI...
                </motion.div>
              )}
            </motion.div>

            {/* Results */}
            <AnimatePresence>
              {finalReady && result && (
                <motion.section
                  key="results-card"
                  className="mt-10 bg-white/90 dark:bg-gray-900/80 backdrop-blur-md border border-white/10 dark:border-gray-700 p-6 rounded-2xl shadow-xl shadow-indigo-500/15 space-y-6"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.4 }}
                >
                  {/* Overall */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-xl font-semibold flex items-center gap-2">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-500 text-xs">
                          ✓
                        </span>
                        Results
                      </h2>
                      {atsScore !== null && (
                        <span className="text-[11px] px-2 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                          ATS Score: {atsScore}/100
                        </span>
                      )}
                    </div>

                    <p className="text-lg">
                      Match Score:{" "}
                      <span className="font-semibold text-indigo-500 dark:text-indigo-400">
                        {result.matchScore}/10
                      </span>{" "}
                      <span className="opacity-80">({result.matchLabel})</span>
                    </p>

                    {hasSkillData && (
                      <p className="text-xs opacity-80">
                        Skills matched:{" "}
                        <span className="font-semibold">{matchedCount}</span> /{" "}
                        <span className="font-semibold">{totalSkills}</span>.
                        Missing:{" "}
                        <span className="font-semibold">{missingCount}</span>.
                      </p>
                    )}

                    <div className="grid sm:grid-cols-2 gap-4 mt-3">
                      {skillStrength !== null && (
                        <div>
                          <p className="text-sm font-semibold flex items-center gap-2">
                            Skill Strength
                            <span className="text-xs px-2 py-[2px] rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
                              {skillStrength}/100
                            </span>
                          </p>
                          <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-gray-800 mt-1 overflow-hidden">
                            <motion.div
                              className="h-2 rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500"
                              style={{ width: `${skillStrength}%` }}
                              initial={{ width: 0 }}
                              animate={{ width: `${skillStrength}%` }}
                              transition={{ duration: 0.7 }}
                            />
                          </div>
                        </div>
                      )}

                      {atsScore !== null && (
                        <div>
                          <p className="text-sm font-semibold flex items-center gap-2">
                            ATS Resume Score
                            <span className="text-xs px-2 py-[2px] rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/30">
                              {atsScore}/100
                            </span>
                          </p>
                          <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-gray-800 mt-1 overflow-hidden">
                            <motion.div
                              className="h-2 rounded-full bg-gradient-to-r from-indigo-400 to-blue-500"
                              style={{ width: `${atsScore}%` }}
                              initial={{ width: 0 }}
                              animate={{ width: `${atsScore}%` }}
                              transition={{ duration: 0.7, delay: 0.1 }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* AI Summary */}
                  <div className="border-t border-gray-200/50 dark:border-gray-700/70 pt-4">
                    <h3 className="font-semibold text-sm flex items-center gap-2">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-purple-500/10 text-purple-500 text-[10px]">
                        AI
                      </span>
                      AI Summary
                    </h3>
                    <p className="mt-2 text-sm opacity-90 leading-relaxed">
                      {aiLoading
                        ? "Generating AI explanation..."
                        : aiSummary || result.explanation}
                    </p>
                  </div>

                  {/* Gap Analysis */}
                  <div className="border-t border-gray-200/50 dark:border-gray-700/70 pt-4">
                    <h3 className="font-semibold text-sm">Gap Analysis</h3>
                    <p className="mt-2 text-sm opacity-90 leading-relaxed">
                      {hasSkillData ? (
                        missingCount > 0 ? (
                          <>
                            You currently match{" "}
                            <span className="font-semibold">
                              {matchedCount}
                            </span>{" "}
                            of{" "}
                            <span className="font-semibold">{totalSkills}</span>{" "}
                            key skills. To get closer to a strong match, focus
                            on:{" "}
                            <span className="font-semibold">
                              {result.missingSkills.join(", ")}
                            </span>
                            .
                          </>
                        ) : (
                          "You appear to cover most of the key skills in this job description."
                        )
                      ) : (
                        "This job description does not list explicit technical skills, so matching is approximate. Focus on showcasing general software development, debugging, and problem-solving strengths."
                      )}
                    </p>
                  </div>

                  {/* Actionable Steps */}
                  <div className="border-t border-gray-200/50 dark:border-gray-700/70 pt-4">
                    <h3 className="font-semibold text-sm">Actionable Steps</h3>
                    <ul className="mt-2 list-disc list-inside text-xs md:text-sm opacity-90 space-y-1">
                      {improvementsForUI.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Matched Skills */}
                  {hasSkillData && (
                    <div className="border-t border-gray-200/50 dark:border-gray-700/70 pt-4">
                      <h3 className="font-bold text-sm">Matched Skills</h3>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {result.matchedSkills.length > 0 ? (
                          result.matchedSkills.map(
                            (skill: string, i: number) => (
                              <span
                                key={i}
                                className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-100 text-xs"
                              >
                                {skill}
                              </span>
                            )
                          )
                        ) : (
                          <span className="text-xs opacity-70">
                            No strong matches detected explicitly from the JD
                            keywords.
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Missing Skills */}
                  {hasSkillData && (
                    <div className="border-t border-gray-200/50 dark:border-gray-700/70 pt-4">
                      <h3 className="font-bold text-sm">
                        Missing / Under-Exposed Skills
                      </h3>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {result.missingSkills.length > 0 ? (
                          result.missingSkills.map(
                            (skill: string, i: number) => (
                              <span
                                key={i}
                                className="px-3 py-1 rounded-full bg-red-100 dark:bg-red-900/80 text-red-800 dark:text-red-100 text-xs"
                              >
                                {skill}
                              </span>
                            )
                          )
                        ) : (
                          <span className="text-xs opacity-70">
                            You seem to cover all major skills derived from the
                            JD.
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* JD Keyword Heatmap */}
                  {jdKeywords.length > 0 && (
                    <div className="border-t border-gray-200/50 dark:border-gray-700/70 pt-4">
                      <h3 className="font-bold text-sm">JD Keyword Heatmap</h3>
                      <p className="text-xs opacity-80 mt-1">
                        Top content-heavy keywords from the JD and whether they
                        appear in your resume.
                      </p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {jdKeywords.map((k) => (
                          <span
                            key={k.word}
                            className={`px-3 py-1 rounded-full text-xs ${
                              k.inResume
                                ? "bg-emerald-100 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-100"
                                : "bg-yellow-100 dark:bg-yellow-800/80 text-yellow-800 dark:text-yellow-50"
                            }`}
                          >
                            {k.word} {k.inResume ? "(covered)" : "(missing)"}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Other Roles */}
                  {roleSuggestions.length > 0 && (
                    <div className="border-t border-gray-200/50 dark:border-gray-700/70 pt-4">
                      <h3 className="font-bold text-sm">
                        Other Roles You May Fit
                      </h3>
                      <div className="mt-2 space-y-2">
                        {roleSuggestions.map((r, i) => (
                          <div
                            key={i}
                            className="p-3 rounded-lg bg-gray-100 dark:bg-gray-800 text-xs border border-gray-200/60 dark:border-gray-700/70"
                          >
                            <p className="font-semibold">
                              {r.role} ({r.match}% match)
                            </p>
                            <p className="opacity-80 mt-1">{r.reason}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Download PDF */}
                  <div className="pt-4 border-t border-gray-200/50 dark:border-gray-700/70 flex justify-end">
                    <motion.button
                      onClick={downloadPDF}
                      className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-full text-xs md:text-sm shadow-md shadow-emerald-500/30 hover:shadow-emerald-400/50 hover:-translate-y-[1px] transition"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      Download PDF Report
                    </motion.button>
                  </div>
                </motion.section>
              )}
            </AnimatePresence>
          </div>
        </main>
      </SignedIn>
      <SignedOut>
        <RedirectToSignIn />
      </SignedOut>
    </>
  );
}
