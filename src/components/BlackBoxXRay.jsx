"use client";

import { useState } from "react";
import Link from "next/link";

const XRAYS = [
  {
    id: "crossentropy",
    wrapper: "nn.CrossEntropyLoss()",
    tag: "Lecture 02 · Classification NN",
    shapeFlow: "(B, 10) logits → (B, 10) probs → (B,) loss",
    summary:
      "Every beginner treats CrossEntropyLoss as a black box. Inside, it is four lines of careful numerical math.",
    lines: [
      {
        code: "logits = logits - logits.max(dim=1, keepdim=True).values",
        note: "Prevents exp() overflow → NaN without changing probabilities.",
        shape: "(B, 10)",
      },
      {
        code: "counts = torch.exp(logits)",
        note: "Turns negative & positive raw scores strictly positive.",
        shape: "(B, 10)",
      },
      {
        code: "probs = counts / counts.sum(dim=1, keepdim=True)",
        note: "Normalizes each row so probabilities sum to 1.0.",
        shape: "(B, 10)",
      },
      {
        code: "loss = -torch.log(probs[range(B), y]).mean()",
        note: "Picks true class prob, logs it to avoid 0.0 underflow, negates to minimize.",
        shape: "scalar",
      },
    ],
    watchUrl: "https://www.youtube.com/watch?v=wRuelk58hdU&t=1695s",
    timestamp: "28:15",
    labHref: "/lab#lecture-02",
  },
  {
    id: "backward",
    wrapper: "loss.backward()",
    tag: "Lecture 02 · Manual Backprop",
    shapeFlow: "scalar loss → (B, 10) → (784, 10) dW",
    summary:
      "Autograd feels mysterious until you write every derivative once by hand and see the shape invariant hold at every line.",
    lines: [
      {
        code: "dprobs = torch.zeros_like(probs)",
        note: "Only the true class entered -log(probs[y]); every other grad is 0.",
        shape: "(B, 10)",
      },
      {
        code: "dprobs[range(B), y] = -1.0 / (B * probs[range(B), y])",
        note: "Derivative of -mean(log(p)) with respect to the true probability.",
        shape: "(B, 10)",
      },
      {
        code: "dhx = (probs - one_hot(y)) / B",
        note: "Softmax + NLL cancel down to: prediction minus truth.",
        shape: "(B, 10)",
      },
      {
        code: "dW = X.T @ dhx  ;  db = dhx.sum(dim=0)",
        note: "Exact matrix chain rule — matches PyTorch autograd to 1e-6.",
        shape: "(784, 10)",
      },
    ],
    watchUrl: "https://www.youtube.com/watch?v=wRuelk58hdU&t=2946s",
    timestamp: "49:06",
    labHref: "/lab#lecture-02",
  },
  {
    id: "step",
    wrapper: "optimizer.step()",
    tag: "Lecture 01 · Linear Regression",
    shapeFlow: "X (N, F) @ w (F,) → y_hat (N,)",
    summary:
      "Training is not magic — it is guessing randomly, measuring how wrong you are, and nudging weights downhill.",
    lines: [
      {
        code: "X_scaled = (X - X.mean(0)) / X.std(0)",
        note: "Without this, lr = 0.01 explodes when feature scales differ 1000×.",
        shape: "(N, F)",
      },
      {
        code: "err = (X_scaled @ w + b) - y",
        note: "Signed prediction error for every training house.",
        shape: "(N,)",
      },
      {
        code: "dw = (2 / N) * (X_scaled.T @ err)",
        note: "Slope telling each weight which way lowers MSE.",
        shape: "(F,)",
      },
      {
        code: "w = w - lr * dw  ;  b = b - lr * (2 / N) * err.sum()",
        note: "Small step opposite the gradient. Repeat until loss flattens.",
        shape: "(F,)",
      },
    ],
    watchUrl: "https://www.youtube.com/watch?v=D8Exwj1_yEQ&t=2763s",
    timestamp: "46:03",
    labHref: "/lab#lecture-01",
  },
  {
    id: "rag",
    wrapper: "retriever.invoke(query)",
    tag: "Lecture 03 · Modular RAG",
    shapeFlow: "query → multi-query → FAISS top-K → RRF",
    summary:
      "Frameworks hide retrieval behind one line. Peeling it back reveals where hallucinations and boundary bugs actually live.",
    lines: [
      {
        code: "chunks = [doc[i:i+size] for i in range(0, len(doc), size-overlap)]",
        note: "Overlap fixes chopped words and lost context at chunk edges.",
        shape: "list[str]",
      },
      {
        code: "vecs = normalize(tfidf.fit_transform(chunks))",
        note: "Sparse lexical vectors normalized so dot product = cosine similarity.",
        shape: "(C, V)",
      },
      {
        code: "hits = [faiss_search(embed(q), k=5) for q in rewrite(query)]",
        note: "Parallel retrieval across multiple rewritten intents.",
        shape: "3 × top-5",
      },
      {
        code: "score[d] += 1.0 / (k + rank)",
        note: "Reciprocal Rank Fusion promotes chunks agreed on by every query.",
        shape: "ranked list",
      },
    ],
    watchUrl: "https://www.youtube.com/watch?v=aenpTk8blIs&t=4200s",
    timestamp: "1:10:00",
    labHref: "/lab#lecture-03",
  },
];

export default function BlackBoxXRay() {
  const [selectedId, setSelectedId] = useState(XRAYS[0].id);
  const [peeled, setPeeled] = useState(true);

  const item = XRAYS.find((x) => x.id === selectedId);

  return (
    <section
      id="xray"
      aria-label="Black-Box Code X-Ray"
      className="mx-auto max-w-6xl px-6 py-16 md:py-20"
    >
      <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-rose-600">
            Interactive Code X-Ray
          </p>
          <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Peel back the black box
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[#475569] sm:text-base">
            Pick a line most tutorials ask you to memorize. Toggle between the
            framework wrapper and what I actually write from scratch on camera.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#0f172a]/15 bg-white p-1">
          <button
            type="button"
            onClick={() => setPeeled(false)}
            className={`rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold transition ${
              !peeled
                ? "bg-[#0f172a] text-white"
                : "text-[#475569] hover:text-[#0f172a]"
            }`}
          >
            Wrapper
          </button>
          <button
            type="button"
            onClick={() => setPeeled(true)}
            className={`rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold transition ${
              peeled
                ? "bg-rose-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Under the hood
          </button>
        </div>
      </div>

      {/* Selector tabs */}
      <div className="mb-4 flex flex-wrap gap-2">
        {XRAYS.map((x) => {
          const active = x.id === selectedId;
          return (
            <button
              key={x.id}
              type="button"
              onClick={() => {
                setSelectedId(x.id);
                setPeeled(true);
              }}
              className={`rounded-lg border px-3.5 py-2 font-mono text-xs font-semibold transition ${
                active
                  ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-800 hover:border-rose-400"
              }`}
            >
              {x.wrapper}
            </button>
          );
        })}
      </div>

      <div className="math-plate overflow-hidden rounded-2xl border border-slate-800 text-slate-100 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 bg-slate-950/60 px-6 py-3.5 font-mono text-[11px]">
          <span className="text-blue-300">{item.tag}</span>
          <span className="text-slate-400">shape: {item.shapeFlow}</span>
        </div>

        <div className="p-6 sm:p-8">
          <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
            {item.summary}
          </p>

          {!peeled ? (
            <div className="mt-6 rounded-xl border border-slate-700 bg-slate-950/90 p-6 font-mono text-base text-slate-200">
              <span className="text-slate-500"># What frameworks show you</span>
              <div className="mt-2 text-lg font-bold text-white">
                {item.wrapper}
              </div>
              <button
                type="button"
                onClick={() => setPeeled(true)}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 font-sans text-xs font-semibold text-white transition hover:bg-blue-500"
              >
                Peel back this line →
              </button>
            </div>
          ) : (
            <ol className="mt-6 space-y-3">
              {item.lines.map((line, i) => (
                <li
                  key={line.code}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-slate-700/80 bg-slate-950/75 px-4 py-3.5 md:grid-cols-12 md:items-center"
                >
                  <div className="md:col-span-7">
                    <div className="flex items-start gap-3">
                      <span className="font-mono text-xs font-bold text-red-400">
                        0{i + 1}
                      </span>
                      <code className="break-words font-mono text-xs text-blue-200 sm:text-[13px]">
                        {line.code}
                      </code>
                    </div>
                  </div>
                  <div className="pl-7 text-xs text-slate-300 md:col-span-4 md:pl-0">
                    {line.note}
                  </div>
                  <div className="pl-7 font-mono text-[11px] text-emerald-400 md:col-span-1 md:pl-0 md:text-right">
                    {line.shape}
                  </div>
                </li>
              ))}
            </ol>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-slate-700/70 pt-4 text-xs font-semibold">
            <a
              href={item.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-300 transition hover:text-blue-200"
            >
              Watch me derive this at {item.timestamp} ↗
            </a>
            <Link
              href={item.labHref}
              className="text-red-300 transition hover:text-red-200"
            >
              Experiment in /lab →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
