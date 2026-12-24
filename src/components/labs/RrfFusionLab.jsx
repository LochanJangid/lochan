"use client";

import { useMemo, useState } from "react";
import LabCardShell from "./LabCardShell";

const DOCS = [
  { id: "A", label: "Chunk A — Origin story & Uncle Ben" },
  { id: "B", label: "Chunk B — Genetics lab spider bite" },
  { id: "C", label: "Chunk C — Web-shooters & chemistry" },
  { id: "D", label: "Chunk D — Daily Bugle & New York" },
];

const INITIAL_RANKINGS = {
  q1: ["B", "A", "C", "D"],
  q2: ["C", "A", "B", "D"],
  q3: ["D", "A", "B", "C"],
};

const QUERY_LABELS = {
  q1: "Q1: Spider-Man powers origin",
  q2: "Q2: Peter Parker character profile",
  q3: "Q3: Who protects New York",
};

export default function RrfFusionLab() {
  const [k, setK] = useState(60);
  const [rankings, setRankings] = useState(INITIAL_RANKINGS);

  function moveUp(qKey, idx) {
    if (idx === 0) return;
    setRankings((prev) => {
      const next = [...prev[qKey]];
      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
      return { ...prev, [qKey]: next };
    });
  }

  const fused = useMemo(() => {
    const scores = new Map();
    const breakdown = new Map();

    for (const d of DOCS) {
      scores.set(d.id, 0);
      breakdown.set(d.id, []);
    }

    Object.entries(rankings).forEach(([qKey, list]) => {
      list.forEach((docId, idx) => {
        const rank = idx + 1; // 1-indexed
        const contrib = 1 / (k + rank);
        scores.set(docId, scores.get(docId) + contrib);
        breakdown.get(docId).push(`${qKey.toUpperCase()} #${rank}`);
      });
    });

    return DOCS.map((d) => ({
      ...d,
      score: scores.get(d.id),
      detail: breakdown.get(d.id).join(" · "),
    })).sort((a, b) => b.score - a.score);
  }, [rankings, k]);

  const maxScore = fused[0]?.score || 1;

  return (
    <LabCardShell
      lectureTag="Lecture 03 · Modular RAG · Lab 07"
      title="Reciprocal Rank Fusion (RRF) across parallel queries"
      timestampLabel="1:10:00"
      watchUrl="https://www.youtube.com/watch?v=aenpTk8blIs&t=4200s"
      howTaught="In Modular RAG, one user query becomes multiple rewritten queries run in parallel. RRF combines their ranked lists with 1 / (k + rank) so a chunk consistently ranked #2 across every query can beat one ranked #1 in just one."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#171923]/10 bg-[#faf9f5] px-4 py-3">
          <div className="font-mono text-xs text-[#171923]">
            RRF(chunk) = Σ 1 / (k + rank) &nbsp;·&nbsp;{" "}
            <span className="text-[#555966]">current k = {k}</span>
          </div>
          <div className="flex items-center gap-3">
            <input
              aria-label="RRF constant k"
              type="range"
              min="1"
              max="100"
              value={k}
              onChange={(e) => setK(Number(e.target.value))}
              className="w-36 accent-red-600"
            />
            <button
              type="button"
              onClick={() => {
                setK(60);
                setRankings(INITIAL_RANKINGS);
              }}
              className="rounded-full border border-[#171923]/15 bg-white px-3 py-1 text-xs font-semibold text-[#555966] hover:text-[#171923]"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {Object.entries(rankings).map(([qKey, list]) => (
            <div
              key={qKey}
              className="rounded-2xl border border-[#171923]/10 bg-[#faf9f5] p-4"
            >
              <p className="mb-3 font-mono text-[11px] font-bold text-[#171923]">
                {QUERY_LABELS[qKey]}
              </p>
              <ul className="space-y-1.5">
                {list.map((docId, idx) => (
                  <li
                    key={docId}
                    className="flex items-center justify-between rounded-xl border border-[#171923]/10 bg-white px-3 py-2 text-xs"
                  >
                    <span className="font-mono text-[#171923]">
                      <span className="mr-2 font-bold text-red-600">
                        #{idx + 1}
                      </span>
                      Chunk {docId}
                    </span>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveUp(qKey, idx)}
                      aria-label={`Move Chunk ${docId} up in ${qKey}`}
                      className="rounded-md border border-[#171923]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#171923] transition hover:border-[#171923] disabled:opacity-30"
                    >
                      ↑ up
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="space-y-3 rounded-2xl border border-[#171923]/10 bg-white p-5">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#555966]">
            Fused ranking (sorted by RRF score)
          </p>
          {fused.map((item, idx) => (
            <div key={item.id} className="space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-[#171923]">
                  <span className="mr-2 font-mono text-red-600">
                    #{idx + 1}
                  </span>
                  {item.label}
                  <span className="ml-2 font-mono text-[11px] font-normal text-[#555966]">
                    ({item.detail})
                  </span>
                </span>
                <span className="font-mono font-bold text-[#171923]">
                  {item.score.toFixed(5)}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#f4f1ea]">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    idx === 0 ? "bg-red-600" : "bg-[#171923]"
                  }`}
                  style={{ width: `${(item.score / maxScore) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </LabCardShell>
  );
}
