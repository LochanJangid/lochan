"use client";

import { useState } from "react";
import Link from "next/link";

const X_MIN = -1;
const X_MAX = 7;
const Y_MAX = 256; // (4*(-1) - 12)^2 = 256

function computeState(x) {
  const pred = 4 * x;
  const error = pred - 12;
  const loss = error * error;
  const grad = 8 * error; // d/dx (4x - 12)^2 = 2(4x - 12)*4
  return { x, pred, error, loss, grad };
}

function toSvgX(x) {
  const padL = 44;
  const padR = 20;
  const w = 520 - padL - padR;
  return padL + ((x - X_MIN) / (X_MAX - X_MIN)) * w;
}

function toSvgY(loss) {
  const padT = 20;
  const padB = 34;
  const h = 250 - padT - padB;
  const clamped = Math.min(loss, Y_MAX);
  return padT + h - (clamped / Y_MAX) * h;
}

function buildCurvePath() {
  const pts = [];
  for (let i = 0; i <= 80; i += 1) {
    const x = X_MIN + (i / 80) * (X_MAX - X_MIN);
    const loss = (4 * x - 12) ** 2;
    pts.push(`${i === 0 ? "M" : "L"}${toSvgX(x).toFixed(1)},${toSvgY(loss).toFixed(1)}`);
  }
  return pts.join(" ");
}

const CURVE_PATH = buildCurvePath();

export default function GradientLab({ showLabLink = true, compact = false }) {
  const [lr, setLr] = useState(0.015);
  const [history, setHistory] = useState([0]);

  const currentX = history[history.length - 1];
  const state = computeState(currentX);
  const isDiverging = !Number.isFinite(state.loss) || Math.abs(currentX - 3) > 6;
  const isConverged = Math.abs(currentX - 3) < 0.01;
  const isOscillating = lr > 0.03125 && !isDiverging && !isConverged;

  function stepOnce() {
    setHistory((prev) => {
      const last = prev[prev.length - 1];
      if (!Number.isFinite(last) || Math.abs(last - 3) > 100) return prev;
      const grad = 8 * (4 * last - 12);
      const next = last - lr * grad;
      return [...prev, next];
    });
  }

  function runTen() {
    setHistory((prev) => {
      const nextHist = [...prev];
      let last = nextHist[nextHist.length - 1];
      for (let i = 0; i < 10; i += 1) {
        if (!Number.isFinite(last) || Math.abs(last - 3) > 100) break;
        const grad = 8 * (4 * last - 12);
        last = last - lr * grad;
        nextHist.push(last);
      }
      return nextHist;
    });
  }

  function reset() {
    setHistory([0]);
  }

  let statusNote = "Starting at x = 0. Pretend we don't know x = 3 yet.";
  let statusColor = "text-[#555966]";
  if (isDiverging) {
    statusNote =
      "Exploded! Learning rate is too high (α > 0.0625 makes every step bigger than the last).";
    statusColor = "text-red-600 font-medium";
  } else if (isConverged) {
    statusNote = "Converged to x ≈ 3.000 — loss is basically zero. That's gradient descent.";
    statusColor = "text-emerald-700 font-medium";
  } else if (isOscillating) {
    statusNote = "Overshooting the valley back and forth — try nudging the learning rate down.";
    statusColor = "text-amber-700 font-medium";
  } else if (history.length > 1) {
    statusNote = "Rolling downhill in the opposite direction of the gradient.";
    statusColor = "text-[#171923]";
  }

  const visibleHistory = history
    .filter((x) => Number.isFinite(x))
    .slice(-16)
    .map((x) => {
      const clampedX = Math.max(X_MIN - 0.1, Math.min(X_MAX + 0.1, x));
      return {
        rawX: x,
        sx: toSvgX(clampedX),
        sy: toSvgY((4 * x - 12) ** 2),
      };
    });

  return (
    <section
      id="lab"
      aria-label="Interactive Gradient Descent Lab"
      className={compact ? "" : "mx-auto max-w-6xl px-6 py-16 md:py-20"}
    >
      <div className="notebook-card overflow-hidden rounded-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-between border-b border-[#111827]/10 p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#b91c1c]">
                Interactive Check · From Part 01
              </p>
              <h2 className="font-editorial mt-2 text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
                Solve <span className="font-mono text-[0.92em]">4x = 12</span> without solving it.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#555966]">
                Every neural network lecture on my channel starts here: pick a
                wrong guess, measure squared error, take the derivative by hand,
                and step downhill. Crank up the learning rate to watch it break.
              </p>

              <div className="mt-5 rounded-2xl border border-[#171923]/10 bg-[#faf9f5] p-4 font-mono text-xs leading-relaxed text-[#171923]">
                <div>L(x) = (4x − 12)²</div>
                <div>dL/dx = 8(4x − 12)</div>
                <div className="text-red-600">x ← x − α · dL/dx</div>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label
                    htmlFor="lr-slider"
                    className="font-mono font-semibold text-[#171923]"
                  >
                    Learning rate (α)
                  </label>
                  <span className="font-mono text-[#555966]">
                    {lr.toFixed(3)}
                    {lr > 0.0625 ? " · unstable" : ""}
                  </span>
                </div>
                <input
                  id="lr-slider"
                  type="range"
                  min="0.005"
                  max="0.070"
                  step="0.001"
                  value={lr}
                  onChange={(e) => {
                    setLr(Number(e.target.value));
                  }}
                  className="w-full accent-red-600"
                />
                <div className="mt-1 flex justify-between font-mono text-[10px] text-[#555966]">
                  <span>0.005 (slow)</span>
                  <span>0.031 (sweet spot)</span>
                  <span>0.070 (boom)</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={stepOnce}
                  className="ink-button rounded-lg border border-[#111827] bg-[#111827] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1f2937]"
                >
                  Step once
                </button>
                <button
                  type="button"
                  onClick={runTen}
                  className="ink-button rounded-lg border border-[#111827]/20 bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:border-[#111827]"
                >
                  Run 10 steps
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-lg border border-[#111827]/15 bg-[#f9f8f4] px-4 py-2 text-xs font-semibold text-[#4b5563] transition hover:border-[#111827]/30 hover:text-[#111827]"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between bg-[#fdfcf9] p-6 sm:p-8 lg:col-span-7">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#171923]/10 bg-white px-3.5 py-2.5">
                <div className="font-mono text-[10px] uppercase text-[#555966]">
                  step
                </div>
                <div className="mt-0.5 font-mono text-base font-bold text-[#171923]">
                  {history.length - 1}
                </div>
              </div>
              <div className="rounded-2xl border border-[#171923]/10 bg-white px-3.5 py-2.5">
                <div className="font-mono text-[10px] uppercase text-[#555966]">
                  x
                </div>
                <div className="mt-0.5 truncate font-mono text-base font-bold text-[#171923]">
                  {Number.isFinite(state.x) ? state.x.toFixed(3) : "∞"}
                </div>
              </div>
              <div className="rounded-2xl border border-[#171923]/10 bg-white px-3.5 py-2.5">
                <div className="font-mono text-[10px] uppercase text-[#555966]">
                  loss
                </div>
                <div className="mt-0.5 truncate font-mono text-base font-bold text-red-600">
                  {Number.isFinite(state.loss) && state.loss < 1e6
                    ? state.loss.toFixed(2)
                    : "∞"}
                </div>
              </div>
              <div className="rounded-2xl border border-[#171923]/10 bg-white px-3.5 py-2.5">
                <div className="font-mono text-[10px] uppercase text-[#555966]">
                  dL/dx
                </div>
                <div className="mt-0.5 truncate font-mono text-base font-bold text-[#171923]">
                  {Number.isFinite(state.grad) && Math.abs(state.grad) < 1e6
                    ? state.grad.toFixed(1)
                    : "∞"}
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-[#171923]/10 bg-white p-3">
              <svg
                viewBox="0 0 520 250"
                className="h-auto w-full"
                role="img"
                aria-label="Loss parabola for (4x minus 12) squared showing gradient descent steps"
              >
                {/* Grid lines */}
                {[0, 64, 128, 192, 256].map((val) => (
                  <g key={val}>
                    <line
                      x1="44"
                      x2="500"
                      y1={toSvgY(val)}
                      y2={toSvgY(val)}
                      stroke="rgba(23,25,35,0.06)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x="38"
                      y={toSvgY(val) + 3}
                      textAnchor="end"
                      fontSize="10"
                      fill="#555966"
                      fontFamily="monospace"
                    >
                      {val}
                    </text>
                  </g>
                ))}

                {/* True minimum line x = 3 */}
                <line
                  x1={toSvgX(3)}
                  x2={toSvgX(3)}
                  y1="20"
                  y2="216"
                  stroke="rgba(16,185,129,0.5)"
                  strokeDasharray="4 4"
                />
                <text
                  x={toSvgX(3)}
                  y="234"
                  textAnchor="middle"
                  fontSize="10"
                  fill="#047857"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  x = 3 (target)
                </text>

                {/* X-axis ticks */}
                {[-1, 0, 1, 2, 4, 5, 6, 7].map((xv) => (
                  <text
                    key={xv}
                    x={toSvgX(xv)}
                    y="234"
                    textAnchor="middle"
                    fontSize="10"
                    fill="#555966"
                    fontFamily="monospace"
                  >
                    {xv}
                  </text>
                ))}

                {/* Parabola */}
                <path
                  d={CURVE_PATH}
                  fill="none"
                  stroke="#171923"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* Descent path */}
                {visibleHistory.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#dc2626"
                    strokeWidth="1.75"
                    strokeDasharray="4 3"
                    points={visibleHistory.map((p) => `${p.sx},${p.sy}`).join(" ")}
                  />
                )}

                {/* Previous points */}
                {visibleHistory.slice(0, -1).map((p, idx) => (
                  <circle
                    key={idx}
                    cx={p.sx}
                    cy={p.sy}
                    r="3.2"
                    fill="#fca5a5"
                    stroke="#dc2626"
                    strokeWidth="1"
                  />
                ))}

                {/* Current point */}
                {visibleHistory.length > 0 && (
                  <circle
                    cx={visibleHistory[visibleHistory.length - 1].sx}
                    cy={visibleHistory[visibleHistory.length - 1].sy}
                    r="6"
                    fill="#dc2626"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                )}
              </svg>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className={`text-xs sm:text-sm ${statusColor}`}>
                {statusNote}
              </p>
              {showLabLink && (
                <Link
                  href="/lab"
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#171923] bg-white px-4 py-1.5 text-xs font-semibold text-[#171923] transition hover:bg-[#171923] hover:text-white"
                >
                  <span>Try all 7 lecture labs</span>
                  <span aria-hidden="true">→</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
