"use client";

import { useState } from "react";
import LabCardShell from "./LabCardShell";

export default function LogLikelihoodLab() {
  const [prob, setProb] = useState(0.4);
  const [count, setCount] = useState(1000);

  // Raw product p^N
  const rawProd = Math.pow(prob, count);
  const logLikelihood = count * Math.log(prob);
  const nll = -Math.log(prob);
  const underflowed = rawProd === 0;

  return (
    <LabCardShell
      lectureTag="Lecture 02 & Short · Loss Function · Lab 04"
      title="Why we use log-likelihood instead of likelihood"
      timestampLabel="39:46"
      watchUrl="https://www.youtube.com/watch?v=wRuelk58hdU&t=2386s"
      howTaught="Independent probabilities multiply: 0.4 × 0.9 = 0.36. Do that 60,000 times for MNIST and the number completely vanishes to 0. Taking log turns multiplication into addition—so the loss stays crisp and computable."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div>
            <div className="mb-1 flex justify-between font-mono text-xs">
              <label htmlFor="ll-prob" className="font-semibold">
                True-class probability (p)
              </label>
              <span className="text-[#555966]">{prob.toFixed(2)}</span>
            </div>
            <input
              id="ll-prob"
              type="range"
              min="0.05"
              max="0.99"
              step="0.01"
              value={prob}
              onChange={(e) => setProb(Number(e.target.value))}
              className="w-full accent-red-600"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between font-mono text-xs">
              <label htmlFor="ll-count" className="font-semibold">
                Number of examples (N)
              </label>
              <span className="text-[#555966]">{count.toLocaleString()}</span>
            </div>
            <input
              id="ll-count"
              type="range"
              min="1"
              max="60000"
              step="50"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full accent-red-600"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[5, 50, 1000, 60000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCount(preset)}
                  className="rounded-full border border-[#171923]/15 bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#171923] hover:border-[#171923]"
                >
                  N = {preset.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <a
            href="https://www.youtube.com/shorts/oYDZvkcFQik"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
          >
            <span aria-hidden="true">⚡</span>
            <span>Watch the 80s Short clip ↗</span>
          </a>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
          <div
            className={`rounded-2xl border p-5 ${
              underflowed
                ? "border-red-300 bg-red-50"
                : "border-[#171923]/10 bg-[#faf9f5]"
            }`}
          >
            <div className="font-mono text-[10px] uppercase text-[#555966]">
              Likelihood (∏ pᵢ)
            </div>
            <div
              className={`mt-2 break-all font-mono text-lg font-bold ${
                underflowed ? "text-red-600" : "text-[#171923]"
              }`}
            >
              {underflowed ? "0 (underflow!)" : rawProd.toExponential(2)}
            </div>
            <p className="mt-2 text-xs text-[#555966]">
              {underflowed
                ? "Too tiny for 64-bit float—literally vanishes to zero."
                : "Shrinking fast every time you multiply another example."}
            </p>
          </div>

          <div className="rounded-2xl border border-[#171923]/10 bg-[#faf9f5] p-5">
            <div className="font-mono text-[10px] uppercase text-[#555966]">
              Log-Likelihood (∑ log pᵢ)
            </div>
            <div className="mt-2 break-all font-mono text-lg font-bold text-emerald-700">
              {logLikelihood.toFixed(2)}
            </div>
            <p className="mt-2 text-xs text-[#555966]">
              Addition instead of multiplication—clean and finite even at N =
              60,000.
            </p>
          </div>

          <div className="rounded-2xl border border-[#171923]/10 bg-[#faf9f5] p-5">
            <div className="font-mono text-[10px] uppercase text-[#555966]">
              Avg NLL (−mean log pᵢ)
            </div>
            <div className="mt-2 font-mono text-lg font-bold text-[#171923]">
              {nll.toFixed(4)}
            </div>
            <p className="mt-2 text-xs text-[#555966]">
              The loss we actually minimize with gradient descent.
            </p>
          </div>
        </div>
      </div>
    </LabCardShell>
  );
}
