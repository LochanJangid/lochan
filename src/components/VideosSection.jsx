"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useProgress } from "./ProgressProvider";

const LAB_ANCHOR_BY_ID = {
  D8Exwj1_yEQ: "/lab#lecture-01",
  wRuelk58hdU: "/lab#lecture-02",
  aenpTk8blIs: "/lab#lecture-03",
};

const PART_LABEL_BY_ID = {
  D8Exwj1_yEQ: "Part 01",
  wRuelk58hdU: "Part 02 · Latest",
  aenpTk8blIs: "Part 03",
};

const ROUTES = [
  {
    id: "D8Exwj1_yEQ",
    prompt: "I know basic Python",
    target: "Start at Part 01 (4x = 12)",
  },
  {
    id: "wRuelk58hdU",
    prompt: "I want manual backprop",
    target: "Jump to Part 02 (MNIST & MLP)",
  },
  {
    id: "aenpTk8blIs",
    prompt: "I'm building RAG / LLMs",
    target: "Start at Part 03 (Zero to Hero)",
  },
];

function LectureModal({
  video,
  checkedSet,
  onToggleChapter,
  onSetChaptersChecked,
  onClose,
}) {
  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    const prevOverflow = document.body.style.overflow;
    if (video) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", onKeyDown);
    }
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [video, onClose]);

  if (!video) return null;

  const chapterKeys = video.chapters.map(
    (ch) => `${video.youtubeId}:${ch.seconds}`
  );
  const doneCount = chapterKeys.filter((k) => checkedSet.has(k)).length;
  const allDone = chapterKeys.length > 0 && doneCount === chapterKeys.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lecture-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white/95 px-6 py-5 backdrop-blur">
          <div>
            <p className="font-mono text-xs font-medium text-rose-600">
              {video.publishedLabel} · {video.duration} · {doneCount}/
              {video.chapters.length} checked
            </p>
            <h3
              id="lecture-modal-title"
              className="mt-1 text-xl font-bold leading-snug tracking-tight text-slate-900 sm:text-2xl"
            >
              {video.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lecture syllabus"
            className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 transition hover:bg-slate-900 hover:text-white"
          >
            Close
          </button>
        </div>

        <div className="space-y-6 p-6">
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            {video.summary}
          </p>

          {video.prerequisites && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <span className="font-mono text-xs font-semibold uppercase text-slate-500">
                Prerequisites:{" "}
              </span>
              <span className="font-medium text-slate-900">
                {video.prerequisites}
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <a
              href={video.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex items-center rounded-lg px-5 py-2.5 text-xs font-semibold"
            >
              Watch on YouTube ↗
            </a>
            {video.notebooks?.map((nb) => (
              <a
                key={nb.url}
                href={nb.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 transition hover:border-slate-900"
              >
                {nb.label} ↗
              </a>
            ))}
          </div>

          {video.whatYouWillBuild?.length > 0 && (
            <div>
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500">
                What you&apos;ll build
              </h4>
              <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {video.whatYouWillBuild.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900"
                  >
                    <span className="mt-0.5 text-emerald-600" aria-hidden="true">
                      ✓
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {video.exercises?.length > 0 && (
            <div>
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500">
                Suggested exercise{video.exercises.length > 1 ? "s" : ""}
              </h4>
              <div className="mt-3 space-y-2.5">
                {video.exercises.map((ex) => (
                  <div
                    key={ex.id}
                    className="rounded-xl border border-rose-200 bg-rose-50/60 p-4"
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      <span className="mr-2 font-mono text-xs text-rose-600">
                        {ex.id}
                      </span>
                      {ex.title}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      {ex.prompt}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500">
                Interactive syllabus — check chapters off as you learn
              </h4>
              <div className="flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-900 transition hover:border-emerald-700">
                  <input
                    type="checkbox"
                    checked={allDone}
                    onChange={(e) =>
                      onSetChaptersChecked(chapterKeys, e.target.checked)
                    }
                    className="h-3.5 w-3.5 rounded accent-emerald-700"
                  />
                  <span>{allDone ? "All done" : "Tick all"}</span>
                </label>
                <span className="font-mono text-[11px] text-emerald-700">
                  saved in this browser
                </span>
              </div>
            </div>
            <ul className="mt-3 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
              {video.chapters.map((ch) => {
                const key = `${video.youtubeId}:${ch.seconds}`;
                const done = checkedSet.has(key);
                return (
                  <li
                    key={key}
                    className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm transition ${
                      done ? "bg-emerald-50/60" : "hover:bg-slate-50"
                    }`}
                  >
                    <label className="flex cursor-pointer items-center gap-3 text-slate-900">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => onToggleChapter(key)}
                        className="h-4 w-4 rounded accent-emerald-700"
                      />
                      <span className="w-14 shrink-0 font-mono text-xs font-semibold text-rose-600">
                        {ch.time}
                      </span>
                      <span
                        className={
                          done ? "text-slate-500 line-through" : "text-slate-900"
                        }
                      >
                        {ch.title}
                      </span>
                    </label>
                    <a
                      href={`${video.watchUrl}&t=${ch.seconds}s`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Jump to ${ch.time} ${ch.title}`}
                      className="shrink-0 rounded-md px-2 py-1 font-mono text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      play ↗
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          {video.references?.length > 0 && (
            <div>
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500">
                Primary sources &amp; documentation
              </h4>
              <ul className="mt-3 flex flex-wrap gap-2">
                {video.references.map((ref) => (
                  <li key={ref.url}>
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-900 transition hover:border-slate-900"
                    >
                      {ref.label} ↗
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VideosSection({ videos, youtube }) {
  const [selected, setSelected] = useState(null);
  const [recommendedId, setRecommendedId] = useState(null);
  const { progress, toggleChapter, setChaptersChecked } = useProgress();

  const checkedSet = new Set(progress.checkedChapters);
  const totalChapters = videos.reduce((acc, v) => acc + v.chapters.length, 0);
  const totalDone = videos.reduce(
    (acc, v) =>
      acc +
      v.chapters.filter((ch) => checkedSet.has(`${v.youtubeId}:${ch.seconds}`))
        .length,
    0
  );
  const pct = totalChapters ? Math.round((totalDone / totalChapters) * 100) : 0;

  return (
    <section
      id="lectures"
      aria-label="YouTube Lectures"
      className="mx-auto max-w-6xl px-6 py-16 md:py-20"
    >
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
            Course Catalog · All Published Lectures
          </p>
          <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Full-length lectures
          </h2>
          <p className="mt-2 max-w-xl text-sm text-slate-600 sm:text-base">
            Check off chapters as you finish them—your progress stays saved
            right in this browser. No account required.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={youtube.subscribeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold"
          >
            <span aria-hidden="true">▶</span>
            <span>Subscribe</span>
          </a>
          <a
            href={youtube.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 transition hover:border-slate-900"
          >
            {youtube.handle} ↗
          </a>
        </div>
      </div>

      {/* Where are you starting? + Saved Progress bar */}
      <div className="notebook-card mb-8 grid grid-cols-1 gap-5 rounded-2xl p-5 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-8">
          <p className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Where are you right now?
          </p>
          <div className="flex flex-wrap gap-2">
            {ROUTES.map((route) => {
              const active = recommendedId === route.id;
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() =>
                    setRecommendedId(active ? null : route.id)
                  }
                  className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                    active
                      ? "border-rose-500 bg-rose-50 text-rose-700"
                      : "border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-400"
                  }`}
                >
                  <span className="font-semibold">{route.prompt}</span>
                  <span className="ml-1.5 font-mono text-[10px] text-slate-500">
                    → {route.target}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <div className="flex items-baseline justify-between font-mono text-xs">
            <span className="font-semibold text-slate-900">Your progress</span>
            <span className="font-bold text-emerald-700">
              {totalDone} / {totalChapters} chapters ({pct}%)
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            Open any Syllabus below to check off chapters.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {videos.map((video) => {
          const isRecommended = recommendedId === video.youtubeId;
          const vDone = video.chapters.filter((ch) =>
            checkedSet.has(`${video.youtubeId}:${ch.seconds}`)
          ).length;

          return (
            <article
              key={video.slug}
              className={`notebook-card notebook-card-hover group flex flex-col overflow-hidden rounded-2xl transition ${
                isRecommended
                  ? "ring-2 ring-rose-500 ring-offset-2 ring-offset-slate-50"
                  : recommendedId
                    ? "opacity-75"
                    : ""
              }`}
            >
              <a
                href={video.watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Watch ${video.title}`}
                className="relative block aspect-video w-full overflow-hidden border-b border-[#0f172a]/10 bg-white"
              >
                {video.thumbnail && (
                  <Image
                    src={video.thumbnail}
                    alt={video.title}
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                  />
                )}

                {isRecommended ? (
                  <span className="absolute left-3 top-3 rounded-md bg-slate-900 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-white shadow-sm">
                    Start here
                  </span>
                ) : (
                  video.isNew && (
                    <span className="absolute left-3 top-3 rounded-md bg-rose-600 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-white shadow-sm">
                      New
                    </span>
                  )
                )}

                <span className="absolute bottom-3 right-3 rounded-md bg-[#0f172a]/90 px-2 py-0.5 font-mono text-[11px] font-medium text-white">
                  {video.duration}
                </span>
              </a>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="font-semibold text-rose-600">
                      {PART_LABEL_BY_ID[video.youtubeId] || "Lecture"}
                    </span>
                    <span className="text-slate-500">
                      {vDone > 0 ? (
                        <span className="font-semibold text-emerald-700">
                          {vDone}/{video.chapters.length} done
                        </span>
                      ) : (
                        `${video.chapters.length} chapters`
                      )}{" "}
                      · {video.publishedLabel}
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-base font-bold leading-snug text-slate-900">
                    <a
                      href={video.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition hover:text-rose-600"
                    >
                      {video.title}
                    </a>
                  </h3>

                  <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#475569]">
                    {video.summary}
                  </p>

                  {video.prerequisites && (
                    <p className="mt-3 font-mono text-[11px] text-[#475569]">
                      <span className="font-semibold text-[#0f172a]">
                        Prereq:
                      </span>{" "}
                      {video.prerequisites}
                    </p>
                  )}

                  {video.companionShort && (
                    <a
                      href={video.companionShort.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-[#dc2626] transition hover:bg-red-100"
                    >
                      <span aria-hidden="true">▸</span>
                      <span>{video.companionShort.title}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>

                <div className="mt-5 space-y-2 border-t border-[#0f172a]/10 pt-4">
                  <a
                    href={video.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ink-button inline-flex w-full items-center justify-center rounded-lg border border-[#0f172a] bg-[#0f172a] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#1e293b]"
                  >
                    Watch lecture ({video.duration}) ↗
                  </a>

                  <div className="grid grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelected(video)}
                      className="inline-flex items-center justify-center rounded-lg border border-[#0f172a]/15 bg-white px-2 py-2 text-[11px] font-semibold text-[#0f172a] transition hover:border-slate-900"
                    >
                      Syllabus
                    </button>

                    {video.notebookUrl && (
                      <a
                        href={video.notebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center rounded-lg border border-[#0f172a]/15 bg-slate-50 px-2 py-2 text-[11px] font-semibold text-[#0f172a] transition hover:border-slate-900"
                      >
                        Colab
                      </a>
                    )}

                    {LAB_ANCHOR_BY_ID[video.youtubeId] && (
                      <Link
                        href={LAB_ANCHOR_BY_ID[video.youtubeId]}
                        className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-[11px] font-semibold text-slate-800 transition hover:bg-slate-100"
                      >
                        Lab
                      </Link>
                    )}

                    <Link
                      href={`/concept-check?exam=${video.slug}`}
                      className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-2 py-2 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100"
                    >
                      Test
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <LectureModal
        video={selected}
        checkedSet={checkedSet}
        onToggleChapter={toggleChapter}
        onSetChaptersChecked={setChaptersChecked}
        onClose={() => setSelected(null)}
      />
    </section>
  );
}
