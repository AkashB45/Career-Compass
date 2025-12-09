"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import ThemeToggle from "@/components/ThemeToggle";

const modules = [
  {
    href: "/analyzer",
    title: "Job Match Analyzer",
    description:
      "Paste your resume & JD to get match score, skill gaps, ATS score, and AI-powered insights.",
    pill: "Match • Gaps • ATS",
    accent: "from-sky-500/20 to-cyan-500/10",
  },
  {
    href: "/career-chat",
    title: "Career Q&A Chat",
    description:
      "Ask anything about skills, roadmaps, switching roles, or interview prep.",
    pill: "Chat • Guidance",
    accent: "from-emerald-500/20 to-teal-500/10",
  },
  {
    href: "/roadmap",
    title: "Roadmap Builder",
    description:
      "Generate skill roadmaps for roles like SDE, DevOps, Cloud, or Data Engineer.",
    pill: "Roadmaps",
    accent: "from-purple-500/20 to-indigo-500/10",
  },
  {
    href: "/resume-improver",
    title: "Resume Improver (AI)",
    description:
      "Rewrite your resume for better ATS, strong action verbs, and quantified impact.",
    pill: "ATS • Rewrite",
    accent: "from-amber-500/20 to-orange-500/10",
  },
  {
    href: "/cover-letter",
    title: "Cover Letter Generator",
    description:
      "Generate tailored cover letters based on your resume and target job description.",
    pill: "HR • Cover Letter",
    accent: "from-rose-500/20 to-pink-500/10",
  },
  {
    href: "/interview",
    title: "Interview Question Generator",
    description:
      "Practice technical, HR, and behavioral questions with AI scoring and feedback.",
    pill: "Q&A • Mock Interview",
    accent: "from-lime-500/20 to-green-500/10",
  },
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-slate-950 text-slate-50">
      {/* OPTIONAL: Background video (put /public/hero-bg.mp4 if you want video) */}
      <div className="pointer-events-none fixed inset-0 -z-30 opacity-30">
        
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-slate-950/90 to-slate-950" />
      </div>

      {/* Glowing blobs */}
      <div className="pointer-events-none fixed -top-40 -left-32 h-80 w-80 rounded-full bg-sky-500/20 blur-3xl -z-20" />
      <div className="pointer-events-none fixed top-20 right-[-6rem] h-72 w-72 rounded-full bg-violet-500/25 blur-3xl -z-20" />
      <div className="pointer-events-none fixed bottom-[-6rem] left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-emerald-500/20 blur-3xl -z-20" />

      {/* Content container */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-0">
        {/* Top bar */}
        <motion.header
          className="flex justify-between items-center pt-6 sm:pt-8 mb-6 sm:mb-10"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500 flex items-center justify-center text-xs font-bold">
              CC
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
                Career Compass
              </h1>
              <p className="text-[10px] sm:text-xs text-slate-400">
                AI Copilot for Applications & Careers
              </p>
            </div>
          </div>
          <ThemeToggle />
        </motion.header>

        {/* HERO SECTION */}
        <section className="pb-16 pt-4 sm:pt-0">
          <div className="grid md:grid-cols-[1.3fr,1fr] gap-8 items-center">
            {/* Left: Hero text */}
            <div>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/70 bg-slate-900/70 px-3 py-1 text-[11px] text-slate-300 backdrop-blur">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Placement-ready AI toolkit • Resume • JD • Interviews</span>
                </div>

                <h2 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
                  Turn your{" "}
                  <span className="bg-gradient-to-r from-sky-400 via-indigo-400 to-emerald-400 bg-clip-text text-transparent">
                    resume, JDs & interviews
                  </span>{" "}
                  into clear, actionable next steps.
                </h2>

                <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-xl">
                  Upload a resume, paste a JD, and let Career Compass analyze fit,
                  auto-generate roadmaps, rewrite resumes, generate cover letters,
                  and coach you for interviews — all in one place.
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/analyzer"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-500/30 hover:bg-sky-400 transition"
                  >
                    Start with Job Match Analyzer
                    <span className="text-xs">↗</span>
                  </Link>

                  <Link
                    href="/interview"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-600 bg-slate-900/60 px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-100 hover:border-sky-500/80 hover:text-sky-200 transition"
                  >
                    Practice Mock Interviews
                  </Link>
                </div>

                <div className="mt-6 flex flex-wrap gap-4 text-[11px] text-slate-400">
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                    <span>JD-aware skill gap analysis</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <span>ATS-focused resume rewriting</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                    <span>AI interview evaluator with STAR feedback</span>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Right: Animated "live preview" card */}
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
              className="relative"
            >
              <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-sky-500/20 via-indigo-500/10 to-emerald-500/20 blur-2xl opacity-70" />
              <div className="relative rounded-3xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5 shadow-xl backdrop-blur">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-slate-300">
                    Live Insight Snapshot
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Ready to Analyze
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3">
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>Match Score</span>
                      <span className="font-semibold text-sky-300">7.5 / 10</span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-400 to-emerald-400"
                        initial={{ width: "0%" }}
                        animate={{ width: "75%" }}
                        transition={{ duration: 1.4, ease: "easeOut", delay: 0.4 }}
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400">
                      Strong alignment in backend, cloud and DSA, with minor gaps
                      in Kubernetes & Terraform.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3">
                      <p className="text-[11px] text-slate-400 mb-1">
                        ATS Resume Score
                      </p>
                      <p className="text-base font-semibold text-emerald-300">
                        82 / 100
                      </p>
                      <p className="mt-1 text-[10px] text-slate-500">
                        Good keywords & structure. Can add more metrics and impact.
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3">
                      <p className="text-[11px] text-slate-400 mb-1">
                        Suggested Roles
                      </p>
                      <ul className="text-[10px] text-slate-300 space-y-1">
                        <li>• Backend Developer</li>
                        <li>• Cloud / DevOps Engineer</li>
                        <li>• ServiceNow Developer</li>
                      </ul>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 p-3">
                    <p className="text-[11px] font-semibold text-slate-200 mb-1">
                      Today&apos;s AI Tip
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Choose one JD, one resume, and one target role. Run Analyzer → Roadmap → Interview
                      to simulate a full application loop.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Scroll hint */}
          <motion.div
            className="mt-10 flex justify-center"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut", delay: 0.6 }}
          >
            <div className="flex flex-col items-center text-[11px] text-slate-500">
              <span>Scroll to explore modules</span>
              <span className="mt-1 inline-flex h-8 w-5 items-start justify-center rounded-full border border-slate-600 p-1">
                <span className="h-2 w-1 rounded-full bg-slate-400 animate-bounce" />
              </span>
            </div>
          </motion.div>
        </section>

        {/* MODULE GRID SECTION */}
        <section className="pb-16">
          <motion.h3
            className="text-sm font-semibold text-slate-300 mb-3 tracking-wide uppercase"
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            Modules
          </motion.h3>

          <motion.p
            className="text-sm text-slate-400 mb-6 max-w-2xl"
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            Build your entire application flow here — from resume scoring to
            interview practice — without leaving a single workspace.
          </motion.p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-4">
            {modules.map((mod, idx) => (
              <motion.div
                key={mod.href}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.6, delay: idx * 0.05 }}
              >
                <Link
                  href={mod.href}
                  className="group relative block h-full"
                >
                  <div className="absolute -inset-px rounded-2xl bg-gradient-to-br from-slate-700/60 to-slate-800/80 opacity-0 group-hover:opacity-100 blur-sm transition" />
                  <div className="relative h-full rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950/90 to-slate-900/80 p-4 sm:p-5 flex flex-col gap-3 hover:border-sky-500/60 transition">
                    <div
                      className={`inline-flex items-center gap-2 rounded-full bg-gradient-to-r ${mod.accent} px-3 py-1 text-[10px] text-sky-100 border border-slate-700/80`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
                      <span>{mod.pill}</span>
                    </div>

                    <div>
                      <h2 className="text-base sm:text-lg font-semibold mb-1 text-slate-50">
                        {mod.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-300">
                        {mod.description}
                      </p>
                    </div>

                    <div className="mt-auto flex items-center justify-between pt-2 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        Open module
                        <span className="transition-transform group-hover:translate-x-0.5">
                          ↗
                        </span>
                      </span>
                      <span className="text-slate-500">
                        Powered by AI insights
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          <p className="text-[11px] text-slate-500 mt-2">
            Tip: Use <span className="text-sky-300">Analyzer → Resume Improver → Cover Letter → Interview</span>{" "}
            in sequence for a full-cycle prep for a single target role.
          </p>
        </section>
      </div>
    </main>
  );
}
