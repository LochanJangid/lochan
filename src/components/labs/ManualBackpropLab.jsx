"use client";

import { useState } from "react";
import LabCardShell from "./LabCardShell";

function computeLoss(hx, target) {
  const maxV = Math.max(...hx);
  const exps = hx.map((v) => Math.exp(v - maxV));
  const sum = exps.reduce((a, b) => a + b, 0);
  const probs = exps.map((e) => e / sum);
  const loss = -Math.log(Math.max(probs[target], 1e-12));
  return { probs, loss };
}

export default function ManualBackpropLab() {
  const [hx, setHx] = useState([1.2, 2.4, 0.3]);
  const [target, setTarget] = useState(0);

  const { probs, loss } = computeLoss(hx, target);
  // Manual gradients:
  // dL / dprobs[i] = -1/p[target] if i === target else 0
  const dprobs = probs.map((p, i) => (i === target ? -1 / p : 0));
  // Combined softmax + NLL gradient: dL / dhx[i] = probs[i] - one_hot[i]
  const dhxManual = probs.map((p, i) => p - (i === target ? 1 : 0));

  // Finite-difference check to prove the manual chain rule is exact
  const eps = 1e-5;
  const dhxCheck = hx.map((_, i) => {
    const plus = [...hx];
    const minus = [...hx];
    plus[i] += eps;
    minus[i] -= eps;
    return (
      (computeLoss(plus, target).loss - computeLoss(minus, target).loss) /
      (2 * eps)
    );
  });

  function updateHx(i, val) {
    setHx((prev) => prev.map((v, idx) => (idx === i ? val : v)));
  }

  return (
    <LabCardShell
      lectureTag="Lecture 02 · Manual Backprop · Lab 05"
      title="Trace gradients backward (and prove them numerically)"
      timestampLabel="49:06"
      watchUrl="https://www.youtube.com/watch?v=wRuelk58hdU&t=2946s"
      howTaught="My golden rule for manual backprop: the gradient tensor always keeps the exact same shape as the forward tensor (dprobs matches probs, dhx matches hx). Pick the true class below and watch only the true class receive dprobs, while Softmax spreads dhx across every logit."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div>
            <p className="mb-2 font-mono text-xs font-semibold text-[#171923]">
              True class (y)
            </p>
            <div className="flex gap-2">
              {[0, 1, 2].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setTarget(c)}
                  className={`flex-1 rounded-full border py-1.5 font-mono text-xs font-semibold transition ${
                    target === c
                      ? "border-[#171923] bg-[#171923] text-white"
                      : "border-[#171923]/15 bg-white text-[#555966]"
                  }`}
                >
                  class {c}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {hx.map((val, i) => (
              <div key={i}>
                <div className="mb-1 flex justify-between font-mono text-xs">
                  <span className="font-semibold text-[#171923]">
                    hx[{i}]{i === target ? " (true class)" : ""}
                  </span>
                  <span className="text-[#555966]">{val.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="-3"
                  max="5"
                  step="0.05"
                  value={val}
                  onChange={(e) => updateHx(i, Number(e.target.value))}
                  className="w-full accent-red-600"
                />
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[#171923]/10 bg-[#faf9f5] p-4 font-mono text-xs leading-relaxed text-[#171923]">
            <div>loss = −log(probs[{target}]) = {loss.toFixed(4)}</div>
            <div className="mt-1 text-[#555966]">
              shape(hx) = (3,) → shape(dhx) = (3,)
            </div>
          </div>
        </div>

        <div className="overflow-x-auto lg:col-span-7">
          <table className="w-full border-collapse overflow-hidden rounded-2xl border border-[#171923]/10 bg-white font-mono text-xs">
            <thead>
              <tr className="border-b border-[#171923]/10 bg-[#faf9f5] text-left text-[11px] text-[#555966]">
                <th className="px-3.5 py-2.5">idx</th>
                <th className="px-3.5 py-2.5">probs</th>
                <th className="px-3.5 py-2.5">dprobs</th>
                <th className="px-3.5 py-2.5">dhx (manual)</th>
                <th className="px-3.5 py-2.5">num check</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171923]/8">
              {[0, 1, 2].map((i) => (
                <tr
                  key={i}
                  className={i === target ? "bg-red-50/50" : "bg-white"}
                >
                  <td className="px-3.5 py-3 font-bold text-[#171923]">
                    [{i}] {i === target ? "★" : ""}
                  </td>
                  <td className="px-3.5 py-3">{probs[i].toFixed(4)}</td>
                  <td
                    className={`px-3.5 py-3 ${
                      i === target ? "font-bold text-red-600" : "text-[#555966]"
                    }`}
                  >
                    {dprobs[i].toFixed(4)}
                  </td>
                  <td className="px-3.5 py-3 font-bold text-[#171923]">
                    {dhxManual[i].toFixed(4)}
                  </td>
                  <td className="px-3.5 py-3 text-emerald-700">
                    {dhxCheck[i].toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className="mt-3 text-xs leading-relaxed text-[#555966]">
            Look at <strong>dprobs</strong>: zero everywhere except the true
            class, because only that probability entered{" "}
            <code>-log(probs[y])</code>. Then <strong>dhx</strong> matches the
            numerical finite-difference check to 4+ decimal places—push the
            true logit up (negative gradient lowers loss) and the wrong logits
            down!
          </p>
        </div>
      </div>
    </LabCardShell>
  );
}
