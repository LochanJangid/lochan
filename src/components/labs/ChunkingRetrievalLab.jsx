"use client";

import { useMemo, useState } from "react";
import LabCardShell from "./LabCardShell";

// Short original illustrative snippet about Peter Parker / Spider-Man (inspired by the corpus used in Lecture 03)
const SAMPLE_TEXT =
  "Peter Parker is a curious high school student in Queens raised by Aunt May and Uncle Ben. On a school field trip to a genetics lab, a genetically altered spider bites Peter on the hand. Overnight he gains wall-crawling grip, proportional strength, and a sharp spider-sense that warns him of danger. After ignoring a fleeing thief, Uncle Ben is killed during a robbery. That loss teaches Peter the lesson that shapes his life: with great power comes great responsibility. He designs mechanical web-shooters using his chemistry knowledge and protects New York as Spider-Man.";

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1);
}

function makeChunks(text, size, overlap) {
  const step = Math.max(10, size - overlap);
  const chunks = [];
  for (let i = 0; i < text.length; i += step) {
    const slice = text.slice(i, i + size);
    const cutsWordStart =
      i > 0 && /[a-zA-Z]/.test(text[i]) && /[a-zA-Z]/.test(text[i - 1]);
    const cutsWordEnd =
      i + size < text.length &&
      /[a-zA-Z]/.test(text[i + size - 1]) &&
      /[a-zA-Z]/.test(text[i + size]);
    chunks.push({
      id: chunks.length + 1,
      start: i,
      end: Math.min(i + size, text.length),
      text: slice,
      cutsWord: cutsWordStart || cutsWordEnd,
    });
    if (i + size >= text.length) break;
  }
  return chunks;
}

function scoreTfIdf(chunks, query) {
  const qTokens = tokenize(query);
  if (!qTokens.length || !chunks.length) return new Map();

  const docsTokens = chunks.map((c) => tokenize(c.text));
  const vocab = Array.from(new Set([...qTokens, ...docsTokens.flat()]));

  const df = new Map();
  for (const term of vocab) {
    let count = 0;
    for (const dt of docsTokens) {
      if (dt.includes(term)) count += 1;
    }
    df.set(term, count);
  }

  function vectorize(tokens) {
    const tf = new Map();
    for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
    const vec = vocab.map((term) => {
      const f = tf.get(term) || 0;
      const idf = Math.log((chunks.length + 1) / ((df.get(term) || 0) + 1)) + 1;
      return f * idf;
    });
    const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0)) || 1;
    return vec.map((v) => v / norm);
  }

  const qVec = vectorize(qTokens);
  const scores = new Map();
  chunks.forEach((c, idx) => {
    const dVec = vectorize(docsTokens[idx]);
    const cos = qVec.reduce((acc, qv, j) => acc + qv * dVec[j], 0);
    scores.set(c.id, cos);
  });
  return scores;
}

export default function ChunkingRetrievalLab() {
  const [chunkSize, setChunkSize] = useState(140);
  const [overlap, setOverlap] = useState(0);
  const [query, setQuery] = useState("who taught Peter responsibility");

  const safeOverlap = Math.min(overlap, chunkSize - 20);
  const chunks = useMemo(
    () => makeChunks(SAMPLE_TEXT, chunkSize, safeOverlap),
    [chunkSize, safeOverlap]
  );
  const scores = useMemo(() => scoreTfIdf(chunks, query), [chunks, query]);

  const topId = useMemo(() => {
    let bestId = null;
    let bestScore = -1;
    for (const [id, s] of scores.entries()) {
      if (s > bestScore) {
        bestScore = s;
        bestId = id;
      }
    }
    return bestScore > 0 ? bestId : null;
  }, [scores]);

  const brokenBoundaries = chunks.filter((c) => c.cutsWord).length;

  return (
    <LabCardShell
      lectureTag="Lecture 03 · RAG Zero to Hero · Lab 06"
      title="Chunk boundaries, overlap & TF-IDF cosine retrieval"
      timestampLabel="03:32"
      watchUrl="https://www.youtube.com/watch?v=aenpTk8blIs&t=212s"
      howTaught="Passing the whole 12k-char Spider-Man file to the LLM wastes tokens, so I wrote a fixed-window loop first—and immediately ran into words getting chopped in half. Add overlap, then query the chunks using pure TF-IDF + cosine similarity (no LangChain!)."
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <div className="mb-1 flex justify-between font-mono text-xs">
              <label htmlFor="chunk-size" className="font-semibold">
                chunk_size (chars)
              </label>
              <span className="text-[#555966]">{chunkSize}</span>
            </div>
            <input
              id="chunk-size"
              type="range"
              min="70"
              max="260"
              step="10"
              value={chunkSize}
              onChange={(e) => setChunkSize(Number(e.target.value))}
              className="w-full accent-red-600"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between font-mono text-xs">
              <label htmlFor="chunk-overlap" className="font-semibold">
                overlap (chars)
              </label>
              <span className="text-[#555966]">{safeOverlap}</span>
            </div>
            <input
              id="chunk-overlap"
              type="range"
              min="0"
              max="80"
              step="5"
              value={safeOverlap}
              onChange={(e) => setOverlap(Number(e.target.value))}
              className="w-full accent-red-600"
            />
          </div>

          <div>
            <label
              htmlFor="rag-query"
              className="mb-1 block font-mono text-xs font-semibold text-[#171923]"
            >
              Search query
            </label>
            <input
              id="rag-query"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. spider bite powers"
              className="w-full rounded-xl border border-[#171923]/15 bg-[#faf9f5] px-3 py-1.5 text-sm text-[#171923] focus:border-[#171923] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full border border-[#171923]/12 bg-[#faf9f5] px-3 py-1 font-mono text-[#171923]">
            {chunks.length} chunks
          </span>
          <span
            className={`rounded-full border px-3 py-1 font-mono ${
              brokenBoundaries > 0
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {brokenBoundaries} chunk{brokenBoundaries === 1 ? "" : "s"} with
            split words
          </span>
          <div className="flex flex-wrap gap-1.5">
            {["web shooters chemistry", "genetics lab spider bite", "Uncle Ben"].map(
              (q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuery(q)}
                  className="rounded-full border border-[#171923]/12 bg-white px-2.5 py-1 text-[11px] font-medium text-[#555966] hover:border-[#171923] hover:text-[#171923]"
                >
                  &ldquo;{q}&rdquo;
                </button>
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {chunks.map((c) => {
            const score = scores.get(c.id) || 0;
            const isTop = c.id === topId;
            return (
              <div
                key={c.id}
                className={`rounded-2xl border p-4 transition ${
                  isTop
                    ? "border-red-400 bg-red-50/50 shadow-sm"
                    : "border-[#171923]/10 bg-[#faf9f5]"
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between font-mono text-[11px]">
                  <span className="font-semibold text-[#171923]">
                    chunk #{c.id}{" "}
                    <span className="font-normal text-[#555966]">
                      [{c.start}:{c.end}]
                    </span>
                    {isTop && (
                      <span className="ml-2 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        TOP MATCH
                      </span>
                    )}
                  </span>
                  <span className="font-bold text-[#171923]">
                    cos={score.toFixed(3)}
                  </span>
                </div>
                <p className="font-mono text-xs leading-relaxed text-[#555966]">
                  &ldquo;{c.text}&rdquo;
                </p>
                {c.cutsWord && (
                  <p className="mt-1.5 font-mono text-[10px] text-amber-700">
                    ⚠ cuts inside a word boundary
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </LabCardShell>
  );
}
