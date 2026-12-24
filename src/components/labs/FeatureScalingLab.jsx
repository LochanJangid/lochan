"use client";

import { useMemo, useState } from "react";
import LabCardShell from "./LabCardShell";

// Small illustrative house-price dataset (area sq ft, bedrooms, price in $k)
const HOUSES = [
  { area: 1200, beds: 2, price: 245 },
  { area: 1650, beds: 3, price: 325 },
  { area: 2100, beds: 3, price: 405 },
  { area: 2500, beds: 4, price: 475 },
  { area: 3100, beds: 4, price: 565 },
  { area: 3600, beds: 5, price: 645 },
];

function stats(vals) {
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const variance =
    vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
  return { mean, std: Math.sqrt(variance) || 1 };
}

const AREA_STATS = stats(HOUSES.map((h) => h.area));
const BEDS_STATS = stats(HOUSES.map((h) => h.beds));

function runGD({ scaled, lr, steps }) {
  let w1 = 0;
  let w2 = 0;
  let b = 0;
  const n = HOUSES.length;
  const losses = [];
  let exploded = false;

  const data = HOUSES.map((h) => ({
    x1: scaled ? (h.area - AREA_STATS.mean) / AREA_STATS.std : h.area,
    x2: scaled ? (h.beds - BEDS_STATS.mean) / BEDS_STATS.std : h.beds,
    y: h.price,
  }));

  for (let s = 0; s < steps; s += 1) {
    let dw1 = 0;
    let dw2 = 0;
    let db = 0;
    let mse = 0;

    for (const d of data) {
      const pred = w1 * d.x1 + w2 * d.x2 + b;
      const err = pred - d.y;
      mse += err * err;
      dw1 += (2 / n) * err * d.x1;
      dw2 += (2 / n) * err * d.x2;
      db += (2 / n) * err;
    }

    mse /= n;
    if (!Number.isFinite(mse) || mse > 1e18) {
      exploded = true;
      losses.push(Infinity);
      break;
    }
    losses.push(mse);

    w1 -= lr * dw1;
    w2 -= lr * dw2;
    b -= lr * db;
  }

  return { w1, w2, b, losses, exploded };
}

export default function FeatureScalingLab() {
  const [scaled, setScaled] = useState(false);
  const [lr, setLr] = useState(0.01);
  const [forgotScaleTest, setForgotScaleTest] = useState(false);

  const result = useMemo(() => runGD({ scaled, lr, steps: 250 }), [scaled, lr]);
  const lastLoss = result.losses[result.losses.length - 1];

  const testArea = 4000;
  const testBeds = 5;
  const tx1 =
    scaled && !forgotScaleTest
      ? (testArea - AREA_STATS.mean) / AREA_STATS.std
      : testArea;
  const tx2 =
    scaled && !forgotScaleTest
      ? (testBeds - BEDS_STATS.mean) / BEDS_STATS.std
      : testBeds;
  const prediction = result.w1 * tx1 + result.w2 * tx2 + result.b;

  const spark = useMemo(() => {
    const finite = result.losses.filter((v) => Number.isFinite(v));
    if (finite.length < 2) return "";
    const maxV = Math.max(...finite, 1);
    const minV = Math.min(...finite, 0);
    const span = maxV - minV || 1;
    return finite
      .map((v, i) => {
        const x = (i / (finite.length - 1)) * 300;
        const y = 84 - ((v - minV) / span) * 72;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [result.losses]);

  return (
    <LabCardShell
      lectureTag="Lecture 01 · Linear Regression · Lab 02"
      title="Why unscaled features explode (and the forgot-to-scale-test bug)"
      timestampLabel="38:53"
      watchUrl="https://www.youtube.com/watch?v=D8Exwj1_yEQ&t=2333s"
      howTaught="Living area is in the thousands while bedrooms is 2–5. With lr = 0.01 on raw data the loss hits NaN immediately. Z-score scaling fixes training—then I accidentally plugged raw 4,000 sq ft into the scaled model and got a ridiculous prediction!"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setScaled(false);
                setForgotScaleTest(false);
              }}
              className={`flex-1 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                !scaled
                  ? "border-[#171923] bg-[#171923] text-white"
                  : "border-[#171923]/15 bg-white text-[#555966]"
              }`}
            >
              Raw features
            </button>
            <button
              type="button"
              onClick={() => setScaled(true)}
              className={`flex-1 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                scaled
                  ? "border-[#171923] bg-[#171923] text-white"
                  : "border-[#171923]/15 bg-white text-[#555966]"
              }`}
            >
              Z-score scaled
            </button>
          </div>

          <div className="rounded-2xl border border-[#171923]/10 bg-[#faf9f5] p-4 font-mono text-xs text-[#171923]">
            <div>z = (x − mean) / std</div>
            <div className="mt-1 text-[#555966]">
              area: mean={AREA_STATS.mean.toFixed(0)}, std=
              {AREA_STATS.std.toFixed(0)} · beds: mean=
              {BEDS_STATS.mean.toFixed(1)}, std={BEDS_STATS.std.toFixed(2)}
            </div>
          </div>

          <div>
            <div className="mb-1 flex justify-between font-mono text-xs">
              <label htmlFor="scaling-lr" className="font-semibold">
                Learning rate
              </label>
              <span className="text-[#555966]">{lr}</span>
            </div>
            <input
              id="scaling-lr"
              type="range"
              min="0.0001"
              max="0.05"
              step="0.0005"
              value={lr}
              onChange={(e) => setLr(Number(e.target.value))}
              className="w-full accent-red-600"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[0.0001, 0.01, 0.03].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLr(preset)}
                  className="rounded-full border border-[#171923]/15 bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#171923] hover:border-[#171923]"
                >
                  lr = {preset}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-[#171923]">
            <input
              type="checkbox"
              checked={forgotScaleTest}
              disabled={!scaled}
              onChange={(e) => setForgotScaleTest(e.target.checked)}
              className="accent-red-600"
            />
            <span>
              Recreate the bug: <strong>forget to scale test input</strong>{" "}
              (4,000 sq ft, 5 beds)
            </span>
          </label>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#171923]/10 bg-[#faf9f5] p-3.5">
              <div className="font-mono text-[10px] uppercase text-[#555966]">
                final MSE loss
              </div>
              <div
                className={`mt-1 truncate font-mono text-base font-bold ${
                  result.exploded ? "text-red-600" : "text-emerald-700"
                }`}
              >
                {result.exploded || !Number.isFinite(lastLoss)
                  ? "NaN / ∞"
                  : lastLoss.toFixed(1)}
              </div>
            </div>

            <div className="rounded-2xl border border-[#171923]/10 bg-[#faf9f5] p-3.5">
              <div className="font-mono text-[10px] uppercase text-[#555966]">
                learned w1 / w2
              </div>
              <div className="mt-1 truncate font-mono text-sm font-bold text-[#171923]">
                {result.exploded
                  ? "exploded"
                  : `${result.w1.toFixed(1)} / ${result.w2.toFixed(1)}`}
              </div>
            </div>

            <div className="rounded-2xl border border-[#171923]/10 bg-[#faf9f5] p-3.5">
              <div className="font-mono text-[10px] uppercase text-[#555966]">
                predict (4000, 5)
              </div>
              <div
                className={`mt-1 truncate font-mono text-base font-bold ${
                  result.exploded || (scaled && forgotScaleTest)
                    ? "text-red-600"
                    : "text-[#171923]"
                }`}
              >
                {result.exploded || !Number.isFinite(prediction)
                  ? "NaN"
                  : `$${prediction.toFixed(0)}k`}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#171923]/10 bg-white p-4">
            <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-[#555966]">
              <span>loss curve (250 steps)</span>
              <span>
                {result.exploded
                  ? "diverged before step 250!"
                  : "smooth descent"}
              </span>
            </div>
            {result.exploded ? (
              <div className="flex h-24 items-center justify-center rounded-xl bg-red-50 font-mono text-xs font-semibold text-red-700">
                Loss exploded past 1e18 — turn on Z-score scaling or shrink lr!
              </div>
            ) : (
              <svg viewBox="0 0 300 96" className="h-24 w-full">
                <polyline
                  fill="none"
                  stroke="#dc2626"
                  strokeWidth="2.5"
                  points={spark}
                />
              </svg>
            )}
          </div>

          {scaled && forgotScaleTest && !result.exploded && (
            <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              Exact bug from [44:16]! Training used z-scores (~ -1.5 to +1.5),
              but you passed raw <strong>4000</strong> directly into{" "}
              <code>w1 * 4000</code>, blowing up the predicted price to{" "}
              <strong>${prediction.toFixed(0)}k</strong> instead of ~
              $700k.
            </p>
          )}
        </div>
      </div>
    </LabCardShell>
  );
}
