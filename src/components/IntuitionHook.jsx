"use client";

import { useState } from "react";
import Link from "next/link";

const TRAPS = [
  {
    id: "underflow",
    tag: "Lecture 02 · 39:46",
    prompt:
      "You multiply 60,000 predicted probabilities like 0.4 × 0.9 × ... on MNIST. What does 64-bit Python return?",
    code: "probs.prod()  # N = 60,000",
    options: [
      { id: "a", label: "A tiny scientific float (e.g. 1e-300)" },
      { id: "b", label: "Literally 0.0 (vanishes)" },
      { id: "c", label: "OverflowError / Infinity" },
    ],
    correct: "b",
    answerTitle: "It literally becomes 0.0 — total underflow.",
    explain:
      "Even at 0.4^1000, IEEE-754 float64 gives up and rounds to zero. Taking log turns multiplication into addition so loss stays crisp and finite even at N = 60,000.",
    watchUrl: "https://www.youtube.com/watch?v=wRuelk58hdU&t=2386s",
    labHref: "/lab#lecture-02",
  },
  {
    id: "softmax",
    tag: "Lecture 02 · 28:15",
    prompt:
      "One raw score (logit) jumps to 720. What happens if you run naive exp(x) / sum(exp(x))?",
    code: "torch.exp(x) / torch.exp(x).sum()",
    options: [
      { id: "a", label: "Returns 1.0 cleanly for that class" },
      { id: "b", label: "Returns NaN (inf / inf)" },
      { id: "c", label: "Slows down but stays accurate" },
    ],
    correct: "b",
    answerTitle: "Boom — NaN from Infinity / Infinity.",
    explain:
      "exp(720) overflows float64 (and exp(89) overflows float32!). Subtract max(x) before exponentiating: the math gives the exact same probabilities while capping the biggest exponent at exp(0) = 1.",
    watchUrl: "https://www.youtube.com/watch?v=wRuelk58hdU&t=1695s",
    labHref: "/lab#lecture-02",
  },
  {
    id: "scaling",
    tag: "Lecture 01 · 38:53",
    prompt:
      "House area is ~2,500 sq ft, bedrooms is ~3. You train with lr = 0.01 on raw numbers. What breaks first?",
    code: "w -= 0.01 * dloss_dw  # unscaled features",
    options: [
      { id: "a", label: "Bedrooms weight explodes, area ignores it" },
      { id: "b", label: "Loss explodes to NaN in a few steps" },
      { id: "c", label: "Converges normally in ~100 steps" },
    ],
    correct: "b",
    answerTitle: "Loss explodes straight to NaN.",
    explain:
      "Because area² is ~6,000,000× larger than bedrooms², one step with lr = 0.01 violently overshoots. Z-score standardization (x - mean) / std brings both features to ~[-3, 3].",
    watchUrl: "https://www.youtube.com/watch?v=D8Exwj1_yEQ&t=2333s",
    labHref: "/lab#lecture-01",
  },
];

export default function IntuitionHook() {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null);

  const trap = TRAPS[idx];
  const isRight = picked === trap.correct;

  function nextTrap() {
    setIdx((prev) => (prev + 1) % TRAPS.length);
    setPicked(null);
  }

  return (
    <div className="math-plate rounded-2xl border border-slate-800 p-5 text-slate-100 shadow-lg sm:p-6">
      <div className="flex items-center justify-between gap-2 border-b border-slate-700/70 pb-3">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full bg-red-500"
            aria-hidden="true"
          />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-blue-300">
            3-Second Intuition Trap
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-400">
          {idx + 1} / {TRAPS.length}
        </span>
      </div>

      <p className="mt-4 font-mono text-[11px] text-slate-400">{trap.tag}</p>
      <p className="mt-1.5 text-sm font-medium leading-relaxed text-white sm:text-[15px]">
        {trap.prompt}
      </p>

      <div className="mt-3 rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 font-mono text-xs text-blue-300">
        {trap.code}
      </div>

      <div className="mt-4 space-y-2">
        {trap.options.map((opt) => {
          const isPicked = picked === opt.id;
          const isCorrectOpt = opt.id === trap.correct;
          let cls =
            "border-slate-700 bg-slate-900/70 text-slate-200 hover:border-blue-400 hover:bg-slate-800";
          if (picked) {
            if (isCorrectOpt) {
              cls = "border-emerald-500 bg-emerald-500/15 text-emerald-200";
            } else if (isPicked) {
              cls = "border-red-500 bg-red-500/15 text-red-200";
            } else {
              cls = "border-slate-800 bg-slate-900/40 text-slate-500";
            }
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={Boolean(picked)}
              onClick={() => setPicked(opt.id)}
              className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${cls}`}
            >
              <span>{opt.label}</span>
              {picked && isCorrectOpt && (
                <span className="font-mono text-[10px] font-bold text-emerald-300">
                  TRUE
                </span>
              )}
              {picked && isPicked && !isCorrectOpt && (
                <span className="font-mono text-[10px] font-bold text-red-300">
                  TRAP
                </span>
              )}
            </button>
          );
        })}
      </div>

      {picked ? (
        <div className="mt-4 rounded-xl border border-slate-700 bg-slate-950/80 p-3.5">
          <p
            className={`text-xs font-bold ${
              isRight ? "text-emerald-300" : "text-amber-300"
            }`}
          >
            {isRight ? "Nice instinct — " : "Most people miss this — "}
            {trap.answerTitle}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            {trap.explain}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5 text-[11px] font-semibold">
            <div className="flex gap-3">
              <a
                href={trap.watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-300 hover:text-blue-200"
              >
                Watch moment ↗
              </a>
              <Link
                href={trap.labHref}
                className="text-red-300 hover:text-red-200"
              >
                Break it in Lab →
              </Link>
            </div>
            <button
              type="button"
              onClick={nextTrap}
              className="rounded-md bg-white px-2.5 py-1 text-[11px] font-bold text-slate-900 transition hover:bg-blue-100"
            >
              Next trap →
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-[11px] text-slate-400">
          Pick an answer — pulled straight from bugs hit on camera.
        </p>
      )}
    </div>
  );
}
