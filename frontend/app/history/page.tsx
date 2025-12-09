"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import ThemeToggle from "@/components/ThemeToggle";
import { SignedIn, SignedOut, RedirectToSignIn } from "@clerk/nextjs";

interface HistoryItem {
  id: number;
  score: number;
  matched: string;
  missing: string;
  explanation: string;
  tip: string;
  created_at: string;
}

export default function HistoryPage() {
  const API = process.env.NEXT_PUBLIC_BACKEND_URL;
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const { data } = await axios.get(`${API}/history`);
        setItems(data || []);
      } catch (e) {
        console.error("History fetch error:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [API]);

  return (
    <>
      <SignedIn>
        <main className="p-8 max-w-4xl mx-auto">
          <header className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">Analysis History</h1>
            <ThemeToggle />
          </header>

          {loading && <p className="text-sm opacity-75">Loading history...</p>}

          {!loading && items.length === 0 && (
            <p className="text-sm opacity-75">
              No analyses saved yet. Run an analysis from the Job Match Analyzer
              page.
            </p>
          )}

          <div className="mt-4 space-y-4">
            {items.map((x) => (
              <div
                key={x.id}
                className="p-4 bg-white dark:bg-gray-800 rounded shadow text-sm"
              >
                <div className="flex justify-between mb-1">
                  <span className="font-semibold">Score: {x.score}/10</span>
                  <span className="opacity-70 text-xs">
                    {new Date(x.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="opacity-80 text-xs md:text-sm mb-1">
                  {x.explanation}
                </p>
                <p className="opacity-60 text-xs">
                  Tip: <span>{x.tip}</span>
                </p>
              </div>
            ))}
          </div>
        </main>
      </SignedIn>
      <SignedOut>
        <RedirectToSignIn />
      </SignedOut>
    </>
  );
}
