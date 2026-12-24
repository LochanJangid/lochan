"use client";

import { useState } from "react";
import LabCardShell from "./LabCardShell";

const CLASSES = ["0", "1", "2", "3", "4"];

export default function SoftmaxStabilityLab() {
  const [logits, setLogits] = useState([2.1, -0.4, 3.0, 0.5, 1.2]);
  const [stabilized, setStabilized] = useState(true);

  const maxLogit = Math.max(...logits);
  const shifted = stabilized ? logits.map((v) => v - maxLogit) : logits;
  const exps = shifted.map((v) => Math.exp(v));
  const sumExp = exps.reduce((a, b) => a + b, 0);
  const probs = exps.map((e) => e / sumExp);
  const hasOverflow =
    !Number.isFinite(sumExp) || probs.some((p) => !Number.isFinite(p));

  function updateLogit(idx, val) {
    setLogits((prev) => prev.map((v, i) => (i === idx ? val : v)));
  }

  return (
    <LabCardShell
      lectureTag="Lecture 02 · Classification NN · Lab 03"
      title="Softmax & why subtracting max(scores) stops NaN"
      timestampLabel="25:00"
      watchUrl="https://www.youtube.com/watch?v=wRuelk58hdU&t=1500s"
      howTaught="Raw scores from matrix multiplication can be huge positive or negative numbers. Exponentiation turns them positive—until one logit hits 710+ (or even 120 in float32!) and exp(x) overflows to infinity. Subtracting max(x) keeps the exact same probabilities."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setStabilized((s) => !s)}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                stabilized
                  ? "border-[#171923] bg-[#171923] text-white"
                  : "border-red-300 bg-red-50 text-red-700"
              }`}
            >
              {stabilized ? "max-shift ON (safe)" : "max-shift OFF (naive)"}
            </button>
            <button
              type="button"
              onClick={() => setLogits([720, 718, 722, 719, 717])}
              className="rounded-full border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
            >
              Push logits to ~720!
            </button>
            <button
              type="button"
              onClick={() => setLogits([2.1, -0.4, 3.0, 0.5, 1.2])}
              className="rounded-full border border-[#171923]/15 bg-[#faf9f5] px-3 py-1.5 text-xs font-semibold text-[#555966] hover:text-[#171923]"
            >
              Reset
            </button>
          </div>

          <div className="space-y-3">
            {logits.map((val, idx) => (
              <div key={CLASSES[idx]}>
                <div className="mb-1 flex justify-between font-mono text-xs">
                  <span className="font-semibold text-[#171923]">
                    digit {CLASSES[idx]} score
                  </span>
                  <span className="text-[#555966]">{val.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="-10"
                  max="750"
                  step="0.5"
                  value={val}
                  onChange={(e) => updateLogit(idx, Number(e.target.value))}
                  className="w-full accent-red-600"
                />
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[#171923]/10 bg-[#faf9f5] p-3.5 font-mono text-[11px] leading-relaxed text-[#171923]">
            <div>max(scores) = {maxLogit.toFixed(1)}</div>
            <div className="text-[#555966]">
              exp(s − max) / sum(exp(s − max)) → always ≤ exp(0) = 1.0
            </div>
          </div>
        </div>

        <div className="space-y-3 lg:col-span-7">
          {hasOverflow && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              Overflow! exp({maxLogit.toFixed(1)}) = Infinity, so Infinity /
              Infinity = <strong>NaN</strong>. Turn max-shift ON to see the
              exact true probabilities!
            </div>
          )}

          <div className="space-y-3 rounded-2xl border border-[#171923]/10 bg-[#faf9f5] p-5">
            {probs.map((p, idx) => {
              const pct = Number.isFinite(p) ? p * 100 : 0;
              return (
                <div key={CLASSES[idx]} className="space-y-1">
                  <div className="flex justify-between font-mono text-xs">
                    <span className="font-semibold text-[#171923]">
                      class {CLASSES[idx]}{" "}
                      <span className="font-normal text-[#555966]">
                        (shifted {shifted[idx].toFixed(1)})
                      </span>
                    </span>
                    <span className="font-bold text-red-600">
                      {Number.isFinite(p) ? `${pct.toFixed(1)}%` : "NaN"}
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-white">
                    <div
                      className="h-full rounded-full bg-[#171923] transition-all duration-150"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="font-mono text-xs text-[#555966]">
            sum(probs) ={" "}
            <strong className="text-[#171923]">
              {hasOverflow
                ? "NaN"
                : probs.reduce((a, b) => a + b, 0).toFixed(6)}
            </strong>
          </p>
        </div>
      </div>
    </LabCardShell>
  );
}
