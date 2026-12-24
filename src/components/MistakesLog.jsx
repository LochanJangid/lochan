const BUGS = [
  {
    ts: "38:53",
    lecture: "Part 01",
    error: "MSE Loss → NaN",
    what: "Trained with lr = 0.01 on unscaled living_area (thousands) vs bedrooms (2–5).",
    fix: "Z-score standardize every feature: (x - mean) / std.",
    url: "https://www.youtube.com/watch?v=D8Exwj1_yEQ&t=2333s",
  },
  {
    ts: "44:16",
    lecture: "Part 01",
    error: "Absurd house price prediction",
    what: "Trained on scaled features, then accidentally passed raw 4,000 sq ft at test time.",
    fix: "Apply the exact training mean & std to every unseen input.",
    url: "https://www.youtube.com/watch?v=D8Exwj1_yEQ&t=2656s",
  },
  {
    ts: "1:46:22",
    lecture: "Part 02",
    error: "Can't call numpy() on tensor",
    what: "Matplotlib converts tensors to NumPy internally, which fails while attached to autograd.",
    fix: "Call W.detach().cpu().view(28, 28) before plotting.",
    url: "https://www.youtube.com/watch?v=wRuelk58hdU&t=6382s",
  },
  {
    ts: "1:11:53",
    lecture: "Part 03",
    error: "'str' object has no attribute 'get'",
    what: "Sorted RRF scores dict using lambda x: x.get(...) where x was the string key.",
    fix: "Sort by lambda x: scores[x] in descending order.",
    url: "https://www.youtube.com/watch?v=aenpTk8blIs&t=4313s",
  },
];

export default function MistakesLog() {
  return (
    <section
      id="mistakes"
      aria-label="Real Debugging Moments Left On Camera"
      className="border-y border-slate-200 bg-white"
    >
      <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
            Radical Transparency
          </p>
          <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            4 real bugs I left on camera
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#475569] sm:text-base">
            Polished tutorials hide the exact moments beginners get stuck for
            hours. I keep every crash, check the error or official docs live,
            and explain why it happened.
          </p>
        </div>

        <div className="mt-9 grid grid-cols-1 gap-4 md:grid-cols-2">
          {BUGS.map((bug) => (
            <a
              key={bug.ts + bug.lecture}
              href={bug.url}
              target="_blank"
              rel="noopener noreferrer"
              className="notebook-card notebook-card-hover group flex flex-col justify-between rounded-xl p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="rounded bg-red-50 px-2 py-0.5 font-semibold text-[#dc2626]">
                    {bug.error}
                  </span>
                  <span className="text-[#475569]">
                    {bug.lecture} · {bug.ts} ↗
                  </span>
                </div>
                <p className="mt-3 text-sm font-medium text-[#0f172a]">
                  {bug.what}
                </p>
              </div>
              <p className="mt-3 border-t border-[#0f172a]/8 pt-2.5 font-mono text-xs text-[#047857]">
                fix → {bug.fix}
              </p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
