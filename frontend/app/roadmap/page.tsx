// frontend/app/roadmap/page.tsx
"use client";

import React, { useCallback, useMemo, useState } from "react";
import { SignedIn, SignedOut, RedirectToSignIn } from "@clerk/nextjs";

import {
  ReactFlow,
  Background,
  Controls,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  Node,
  Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import ThemeToggle from "@/components/ThemeToggle";
import axios from "axios";
import * as htmlToImage from "html-to-image";
import jsPDF from "jspdf";

const API = process.env.NEXT_PUBLIC_BACKEND_URL;

interface RoadmapStep {
  id: string;
  label: string;
  category?: string;
  dependsOn?: string[];
  resourceUrl?: string;
}

interface HistoryItem {
  id?: string;
  title: string;
  createdAt?: string;
  nodes: Node[];
  edges: Edge[];
}

export default function RoadmapPage() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [aiQuery, setAiQuery] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);

  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [selectedStep, setSelectedStep] = useState<RoadmapStep | null>(null);
  const [rawSteps, setRawSteps] = useState<RoadmapStep[]>([]);

  // =========================================
  // React Flow handlers (diagram is static to user)
  // =========================================
  const onNodesChange = useCallback(
    (changes: any) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );

  const onEdgesChange = useCallback(
    (changes: any) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const onConnect = useCallback(
    (params: any) => setEdges((eds) => addEdge(params, eds)),
    []
  );

  const onNodeClick = useCallback(
    (_: any, node: Node) => {
      const found = rawSteps.find((s) => s.id === node.id);
      if (found) setSelectedStep(found);
    },
    [rawSteps]
  );

  // =========================================
  // Resource URL fallback
  // =========================================
  const fallbackResourceFor = (step: RoadmapStep): string => {
    const label = (step.label || "").toLowerCase();
    const cat = (step.category || "").toLowerCase();

    if (label.includes("html") || label.includes("css")) {
      return "https://developer.mozilla.org/en-US/docs/Learn";
    }
    if (label.includes("javascript") || label.includes("js")) {
      return "https://javascript.info";
    }
    if (label.includes("react")) {
      return "https://react.dev/learn";
    }
    if (label.includes("node") || label.includes("backend")) {
      return "https://nodejs.dev/en/learn/";
    }
    if (label.includes("git") || label.includes("github")) {
      return "https://git-scm.com/doc";
    }
    if (cat.includes("devops") || label.includes("docker")) {
      return "https://docs.docker.com/get-started/overview/";
    }
    return "https://www.freecodecamp.org/learn";
  };

  // =========================================
  // AI Roadmap generation
  // =========================================
  const generateRoadmapAI = async () => {
    if (!aiQuery.trim() || !API) return;

    setLoadingAI(true);
    setSelectedStep(null);

    try {
      const { data } = await axios.post(`${API}/roadmap/`, {
        query: aiQuery.trim(),
      });

      let parsed: RoadmapStep[] = [];
      try {
        parsed = JSON.parse(data.roadmap || "[]");
      } catch {
        parsed = [];
      }

      if (!Array.isArray(parsed) || parsed.length === 0) {
        alert("AI did not return a valid roadmap.");
        setLoadingAI(false);
        return;
      }

      setRawSteps(parsed);

      // ---- Layout: group by category in columns ----
      const categories = Array.from(
        new Set(parsed.map((s) => s.category || "General").map((c) => c.trim()))
      );

      const colGap = 260;
      const rowGap = 110;
      const xStart = 220;
      const yStart = 60;

      const countsPerCat: Record<string, number> = {};
      categories.forEach((c) => (countsPerCat[c] = 0));

      const layoutNodes: Node[] = parsed.map((step) => {
        const cat = (step.category || "General").trim();
        const colIndex = categories.indexOf(cat);
        const colCount = countsPerCat[cat];

        const x = xStart + colIndex * colGap;
        const y = yStart + colCount * rowGap;

        countsPerCat[cat] = colCount + 1;

        return {
          id: step.id,
          position: { x, y },
          data: { label: step.label },
          style: {
            padding: 12,
            borderRadius: 12,
            fontSize: 11,
            background: "#020617",
            color: "#E5E7EB",
            border: "1px solid rgba(56,189,248,0.5)",
            boxShadow: "0 0 16px rgba(56,189,248,0.25)",
            minWidth: 190,
            textAlign: "center",
            cursor: "pointer",
          },
        };
      });

      const layoutEdges: Edge[] = parsed
        .filter((s) => Array.isArray(s.dependsOn))
        .flatMap((s) =>
          (s.dependsOn as string[]).map((depId) => ({
            id: `e-${depId}-${s.id}`,
            source: depId,
            target: s.id,
            type: "smoothstep",
            animated: false,
            style: { stroke: "#38bdf8", strokeWidth: 1.4 },
          }))
        );

      setNodes(layoutNodes);
      setEdges(layoutEdges);
    } catch (err) {
      console.error("AI roadmap error:", err);
      alert("AI roadmap generation failed. Check backend logs.");
    } finally {
      setLoadingAI(false);
    }
  };

  // =========================================
  // Save / Load roadmap
  // =========================================
  const saveRoadmap = async () => {
    if (!API) return;
    try {
      await axios.post(`${API}/history/roadmap/save`, {
        title: aiQuery || "Custom Roadmap",
        nodes,
        edges,
      });
      alert("Roadmap saved.");
    } catch (err) {
      console.error("Save roadmap error:", err);
      alert("Could not save roadmap.");
    }
  };

  const loadHistory = async () => {
    if (!API) return;
    setLoadingHistory(true);
    try {
      const { data } = await axios.get(`${API}/history/roadmap/all`);
      setHistoryList(data.items || []);
    } catch (err) {
      console.error("Load roadmap history error:", err);
      alert("Could not fetch saved roadmaps.");
    } finally {
      setLoadingHistory(false);
    }
  };

  const loadSelectedHistory = (item: HistoryItem) => {
    if (!item) return;
    setNodes(item.nodes || []);
    setEdges(item.edges || []);
    setSelectedStep(null);
  };

  // =========================================
  // Export PNG / PDF
  // =========================================
  const exportPNG = async () => {
    const el = document.getElementById("flow-wrapper");
    if (!el) return;

    try {
      const dataUrl = await htmlToImage.toPng(el, {
        backgroundColor: "#020617",
        width: el.scrollWidth,
        height: el.scrollHeight,
      });

      const link = document.createElement("a");
      link.download = "roadmap.png";
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error("PNG export failed:", error);
    }
  };

  const exportPDF = async () => {
    const el = document.getElementById("flow-wrapper");
    if (!el) return;

    try {
      const dataUrl = await htmlToImage.toPng(el, {
        backgroundColor: "#020617",
        width: el.scrollWidth,
        height: el.scrollHeight,
      });

      const pdf = new jsPDF("landscape", "mm", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      const imgProps = pdf.getImageProperties(dataUrl);
      const imgRatio = imgProps.width / imgProps.height;

      let renderWidth = pageWidth;
      let renderHeight = renderWidth / imgRatio;

      if (renderHeight > pageHeight) {
        renderHeight = pageHeight;
        renderWidth = renderHeight * imgRatio;
      }

      const x = (pageWidth - renderWidth) / 2;
      const y = (pageHeight - renderHeight) / 2;

      pdf.addImage(dataUrl, "PNG", x, y, renderWidth, renderHeight);
      pdf.save("roadmap.pdf");
    } catch (error) {
      console.error("PDF export failed:", error);
    }
  };

  // =========================================
  // Selected step details
  // =========================================
  const selectedResourceUrl = useMemo(() => {
    if (!selectedStep) return null;
    return selectedStep.resourceUrl || fallbackResourceFor(selectedStep);
  }, [selectedStep]);

  return (
    <>
      <SignedIn>
        <main className="relative min-h-screen overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
          {/* Decorative background blobs */}
          <div className="pointer-events-none absolute -top-40 -right-32 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 -left-32 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative z-10 p-6 max-w-7xl mx-auto">
            {/* HEADER */}
            <header className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-sky-400 via-indigo-400 to-fuchsia-400 bg-clip-text text-transparent drop-shadow-sm">
                  AI Roadmap Generator
                </h1>
                <p className="mt-1 text-xs md:text-sm text-slate-300/80">
                  Turn a role or goal into a structured learning roadmap with
                  dependencies, resources, and export options.
                </p>
              </div>
              <ThemeToggle />
            </header>

            <div className="grid grid-cols-12 gap-5 mt-4">
              {/* LEFT SIDEBAR */}
              <aside className="col-span-12 md:col-span-4 lg:col-span-3 space-y-5">
                {/* Generator Panel */}
                <div className="relative overflow-hidden rounded-2xl border border-slate-700/70 bg-slate-900/80 shadow-[0_0_30px_rgba(15,23,42,0.8)]">
                  <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-sky-500/70 to-transparent" />
                  <div className="p-4">
                    <h2 className="text-sm font-semibold text-sky-300 tracking-wide">
                      Generate Roadmap
                    </h2>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Describe your goal, role, or stack. Example:{" "}
                      <span className="text-sky-300">
                        “Roadmap for backend engineer (Java + Spring)”
                      </span>
                    </p>

                    <textarea
                      value={aiQuery}
                      onChange={(e) => setAiQuery(e.target.value)}
                      placeholder="e.g. Roadmap for DevOps engineer"
                      className="mt-3 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 text-xs text-slate-100 outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-500/70 resize-none min-h-[70px] transition"
                    />

                    <button
                      onClick={generateRoadmapAI}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-sky-900/40 transition hover:from-sky-400 hover:to-indigo-400 hover:-translate-y-0.5 disabled:opacity-60 disabled:hover:translate-y-0"
                      disabled={loadingAI}
                    >
                      {loadingAI && (
                        <span className="inline-block h-3 w-3 rounded-full border-2 border-white/80 border-t-transparent animate-spin" />
                      )}
                      {loadingAI ? "Generating roadmap…" : "Generate Roadmap"}
                    </button>
                  </div>
                </div>

                {/* Save / Load Panel */}
                <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-4 shadow-[0_0_25px_rgba(15,23,42,0.9)]">
                  <h2 className="text-sm font-semibold text-indigo-300 tracking-wide">
                    Save & Load
                  </h2>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Save this roadmap for later or reload one of your previous
                    versions.
                  </p>

                  <div className="mt-3 space-y-2">
                    <button
                      onClick={saveRoadmap}
                      className="w-full rounded-xl bg-emerald-500/90 px-3 py-2 text-xs font-semibold text-emerald-50 shadow-md shadow-emerald-900/40 transition hover:bg-emerald-400 hover:-translate-y-0.5"
                    >
                      Save Roadmap
                    </button>
                    <button
                      onClick={loadHistory}
                      className="w-full rounded-xl bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 shadow-md shadow-slate-950/40 transition hover:bg-slate-700 hover:-translate-y-0.5"
                    >
                      {loadingHistory
                        ? "Loading history…"
                        : "Load Saved Roadmaps"}
                    </button>
                  </div>

                  {historyList.length > 0 && (
                    <div className="mt-3 max-h-44 overflow-y-auto rounded-xl border border-slate-700/70 bg-slate-950/60 p-2 text-[11px] space-y-1">
                      {historyList.map((h, idx) => (
                        <button
                          key={idx}
                          onClick={() => loadSelectedHistory(h)}
                          className="w-full rounded-lg px-2 py-1 text-left text-slate-200 hover:bg-slate-800/80 transition"
                        >
                          <span className="font-medium">{h.title}</span>
                          {h.createdAt && (
                            <span className="ml-1 text-[10px] text-slate-400">
                              ({h.createdAt})
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Export Panel */}
                <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-4 shadow-[0_0_25px_rgba(15,23,42,0.9)]">
                  <h2 className="text-sm font-semibold text-fuchsia-300 tracking-wide">
                    Export
                  </h2>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Capture the current roadmap as a shareable image or PDF.
                  </p>

                  <div className="mt-3 space-y-2">
                    <button
                      onClick={exportPNG}
                      className="w-full rounded-xl bg-fuchsia-500/90 px-3 py-2 text-xs font-semibold text-fuchsia-50 shadow-md shadow-fuchsia-900/40 transition hover:bg-fuchsia-400 hover:-translate-y-0.5"
                    >
                      Export as PNG
                    </button>
                    <button
                      onClick={exportPDF}
                      className="w-full rounded-xl bg-fuchsia-800 px-3 py-2 text-xs font-semibold text-fuchsia-50 shadow-md shadow-fuchsia-900/40 transition hover:bg-fuchsia-700 hover:-translate-y-0.5"
                    >
                      Export as PDF
                    </button>
                  </div>
                </div>

                {/* Step Details */}
                {selectedStep && (
                  <div className="rounded-2xl border border-slate-700/70 bg-slate-950/90 p-4 shadow-[0_0_25px_rgba(15,23,42,1)] animate-in fade-in zoom-in-95">
                    <h2 className="text-sm font-semibold text-sky-300 tracking-wide">
                      Step Details
                    </h2>
                    <p className="mt-2 text-xs text-slate-50 font-medium">
                      {selectedStep.label}
                    </p>
                    {selectedStep.category && (
                      <p className="mt-1 text-[11px] text-slate-400">
                        Category:{" "}
                        <span className="text-slate-100">
                          {selectedStep.category}
                        </span>
                      </p>
                    )}
                    {selectedResourceUrl && (
                      <button
                        className="mt-3 inline-flex items-center gap-1 text-[11px] text-sky-300 hover:text-sky-200 underline underline-offset-2"
                        onClick={() =>
                          window.open(selectedResourceUrl, "_blank", "noopener")
                        }
                      >
                        Learn more from recommended resource ↗
                      </button>
                    )}
                  </div>
                )}
              </aside>

              {/* FLOW CANVAS */}
              <section className="col-span-12 md:col-span-8 lg:col-span-9">
                <div
                  id="flow-wrapper"
                  className="relative h-[78vh] rounded-2xl border border-slate-800/80 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 shadow-[0_0_40px_rgba(15,23,42,1)] overflow-hidden"
                >
                  {/* subtle glow strip top */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-500/60 to-transparent" />
                  {/* ReactFlow canvas */}
                  <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    onConnect={onConnect}
                    onNodeClick={onNodeClick}
                    fitView
                    nodesDraggable={false}
                    nodesConnectable={false}
                    elementsSelectable={false}
                    zoomOnScroll
                    zoomOnPinch
                    panOnScroll
                  >
                    <Background gap={26} size={1.2} />
                    <Controls
                      showInteractive={false}
                      className="!bg-slate-900/80 !border-slate-700 !text-slate-200"
                    />
                  </ReactFlow>

                  {/* Helper empty state */}
                  {nodes.length === 0 && !loadingAI && (
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center text-slate-400 text-xs md:text-sm">
                      <p className="font-medium text-slate-200 mb-1">
                        No roadmap yet
                      </p>
                      <p className="max-w-xs">
                        Start by describing a goal or role in the left panel,
                        then hit{" "}
                        <span className="text-sky-300 font-semibold">
                          Generate Roadmap
                        </span>
                        .
                      </p>
                    </div>
                  )}

                  {loadingAI && (
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-slate-950/40 backdrop-blur-[1px]">
                      <div className="h-8 w-8 rounded-full border-2 border-sky-400 border-t-transparent animate-spin mb-3" />
                      <p className="text-xs md:text-sm text-slate-200">
                        Crafting your roadmap with AI…
                      </p>
                    </div>
                  )}
                </div>
              </section>
            </div>
          </div>
        </main>
      </SignedIn>
      <SignedOut>
        <RedirectToSignIn />
      </SignedOut>
    </>
  );
}
