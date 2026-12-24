"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const LabSkeleton = () => (
  <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
);

const GradientLab = dynamic(() => import("./GradientLab"), {
  loading: LabSkeleton,
});
const FeatureScalingLab = dynamic(() => import("./labs/FeatureScalingLab"), {
  loading: LabSkeleton,
});
const SoftmaxStabilityLab = dynamic(
  () => import("./labs/SoftmaxStabilityLab"),
  { loading: LabSkeleton }
);
const LogLikelihoodLab = dynamic(() => import("./labs/LogLikelihoodLab"), {
  loading: LabSkeleton,
});
const ManualBackpropLab = dynamic(() => import("./labs/ManualBackpropLab"), {
  loading: LabSkeleton,
});
const ChunkingRetrievalLab = dynamic(
  () => import("./labs/ChunkingRetrievalLab"),
  { loading: LabSkeleton }
);
const RrfFusionLab = dynamic(() => import("./labs/RrfFusionLab"), {
  loading: LabSkeleton,
});

const LECTURE_TABS = [
  {
    id: "lecture-01",
    shortLabel: "Lecture 01",
    title: "Linear Regression & Gradient Descent",
    videoId: "D8Exwj1_yEQ",
    duration: "1:05:23",
    labCount: 2,
    watchUrl: "https://www.youtube.com/watch?v=D8Exwj1_yEQ",
    description:
      "Start with 4x = 12, watch learning rates overshoot, then fix unscaled house-price features with z-score standardization.",
  },
  {
    id: "lecture-02",
    shortLabel: "Lecture 02",
    title: "Classification NN & Manual Backprop",
    videoId: "wRuelk58hdU",
    duration: "2:18:03",
    labCount: 3,
    watchUrl: "https://www.youtube.com/watch?v=wRuelk58hdU",
    description:
      "Prevent Softmax overflow, see why raw likelihood vanishes to 0, and verify manual backpropagation gradients numerically.",
  },
  {
    id: "lecture-03",
    shortLabel: "Lecture 03",
    title: "RAG: Zero to Hero",
    videoId: "aenpTk8blIs",
    duration: "1:19:21",
    labCount: 2,
    watchUrl: "https://www.youtube.com/watch?v=aenpTk8blIs",
    description:
      "Inspect chunk boundary cuts and TF-IDF cosine retrieval on the Spider-Man corpus, then fuse rankings with RRF.",
  },
];

export default function LabWorkspace() {
  const [activeId, setActiveId] = useState("lecture-01");

  // Sync with URL hash so deep links like /lab#lecture-02 open the right tab
  useEffect(() => {
    function syncFromHash() {
      const hash = window.location.hash.replace("#", "");
      if (LECTURE_TABS.some((t) => t.id === hash)) {
        setActiveId(hash);
      }
    }
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  function selectLecture(id) {
    setActiveId(id);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${id}`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const activeIdx = LECTURE_TABS.findIndex((t) => t.id === activeId);
  const active = LECTURE_TABS[activeIdx] || LECTURE_TABS[0];
  const prev = activeIdx > 0 ? LECTURE_TABS[activeIdx - 1] : null;
  const next =
    activeIdx < LECTURE_TABS.length - 1 ? LECTURE_TABS[activeIdx + 1] : null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 md:py-14">
      {/* Lecture Tabs — only one lecture's labs visible at a time */}
      <div
        role="tablist"
        aria-label="Choose a lecture lab"
        className="grid grid-cols-1 gap-3 md:grid-cols-3"
      >
        {LECTURE_TABS.map((tab) => {
          const isActive = tab.id === active.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => selectLecture(tab.id)}
              className={`flex flex-col rounded-2xl border p-4 text-left transition ${
                isActive
                  ? "border-slate-900 bg-slate-900 text-white shadow-md"
                  : "border-slate-200 bg-white text-slate-900 hover:border-rose-300 hover:bg-slate-50"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2 text-xs">
                <span
                  className={`font-bold ${
                    isActive ? "text-rose-400" : "text-rose-600"
                  }`}
                >
                  {tab.shortLabel}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                    isActive
                      ? "bg-slate-800 text-slate-200"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {tab.labCount} labs
                </span>
              </div>
              <span className="mt-2 text-sm font-bold leading-snug">
                {tab.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Lecture Header */}
      <div className="mt-10 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-rose-600">
            {active.shortLabel} · {active.videoId}
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {active.title}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            {active.description}
          </p>
        </div>
        <a
          href={active.watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 transition hover:border-slate-900"
        >
          Watch full lecture ({active.duration}) ↗
        </a>
      </div>

      {/* Only the active lecture's labs render */}
      <div role="tabpanel" className="mt-8 space-y-8">
        {active.id === "lecture-01" && (
          <>
            <GradientLab showLabLink={false} compact />
            <FeatureScalingLab />
          </>
        )}

        {active.id === "lecture-02" && (
          <>
            <SoftmaxStabilityLab />
            <LogLikelihoodLab />
            <ManualBackpropLab />
          </>
        )}

        {active.id === "lecture-03" && (
          <>
            <ChunkingRetrievalLab />
            <RrfFusionLab />
          </>
        )}
      </div>

      {/* Prev / Next lecture switcher */}
      <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6">
        {prev ? (
          <button
            type="button"
            onClick={() => selectLecture(prev.id)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 transition hover:border-slate-900"
          >
            ← {prev.shortLabel}: {prev.title}
          </button>
        ) : (
          <span />
        )}

        {next && (
          <button
            type="button"
            onClick={() => selectLecture(next.id)}
            className="btn-primary rounded-lg px-5 py-2.5 text-xs font-semibold"
          >
            {next.shortLabel}: {next.title} →
          </button>
        )}
      </div>
    </div>
  );
}
