"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useProgress } from "./ProgressProvider";

const LAB_ANCHOR_BY_ID = {
  D8Exwj1_yEQ: "/lab#lecture-01",
  wRuelk58hdU: "/lab#lecture-02",
  aenpTk8blIs: "/lab#lecture-03",
};

export default function PlaylistCurriculum({ videos }) {
  const { progress, toggleChapter, setChaptersChecked } = useProgress();
  const [openSyllabi, setOpenSyllabi] = useState({});

  function toggleSyllabus(youtubeId) {
    setOpenSyllabi((prev) => ({ ...prev, [youtubeId]: !prev[youtubeId] }));
  }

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
    <div className="space-y-8">
      {/* Track Progress Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Track progress
          </p>
          <p className="mt-0.5 text-sm text-slate-700">
            <strong className="text-slate-900">
              {totalDone} of {totalChapters}
            </strong>{" "}
            chapters completed ({pct}%) — saved automatically in this browser.
          </p>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 sm:w-56">
          <div
            className="h-full rounded-full bg-rose-600 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Each lecture module */}
      {videos.map((video, index) => {
        const chapterKeys = video.chapters.map(
          (ch) => `${video.youtubeId}:${ch.seconds}`
        );
        const doneInVideo = chapterKeys.filter((k) => checkedSet.has(k)).length;
        const allDoneInVideo =
          chapterKeys.length > 0 && doneInVideo === chapterKeys.length;
        const isSyllabusOpen = Boolean(openSyllabi[video.youtubeId]);
        const syllabusId = `syllabus-${video.youtubeId}`;

        return (
          <article
            key={video.youtubeId}
            id={video.slug}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            {/* Module top summary */}
            <div className="grid grid-cols-1 gap-6 border-b border-slate-200 p-6 lg:grid-cols-12 lg:p-8">
              <div className="lg:col-span-5">
                <a
                  href={video.watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative block aspect-video overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                >
                  {video.thumbnail && (
                    <Image
                      src={video.thumbnail}
                      alt={video.title}
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                  )}
                  <span className="absolute bottom-3 right-3 rounded-md bg-slate-900/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                    {video.duration}
                  </span>
                </a>
              </div>

              <div className="flex flex-col justify-between lg:col-span-7">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className="rounded-md bg-rose-50 px-2.5 py-0.5 text-rose-700">
                      Lecture 0{index + 1}
                    </span>
                    <span className="text-slate-500">
                      {video.publishedLabel}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-600">
                      {doneInVideo}/{video.chapters.length} chapters done
                    </span>
                  </div>

                  <h2 className="mt-3 text-xl font-bold leading-snug tracking-tight text-slate-900 sm:text-2xl">
                    {video.title}
                  </h2>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                    {video.summary}
                  </p>

                  {video.prerequisites && (
                    <p className="mt-3 text-xs text-slate-600">
                      <span className="font-semibold text-slate-900">
                        Prerequisites:
                      </span>{" "}
                      {video.prerequisites}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <a
                    href={video.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary inline-flex items-center rounded-lg px-5 py-2.5 text-xs font-semibold sm:text-sm"
                  >
                    Watch on YouTube ↗
                  </a>
                  {video.notebooks?.map((nb) => (
                    <a
                      key={nb.url}
                      href={nb.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 transition hover:border-slate-900 sm:text-sm"
                    >
                      {nb.label} ↗
                    </a>
                  ))}
                  {LAB_ANCHOR_BY_ID[video.youtubeId] && (
                    <Link
                      href={LAB_ANCHOR_BY_ID[video.youtubeId]}
                      className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-900 transition hover:border-slate-900 sm:text-sm"
                    >
                      Interactive Lab →
                    </Link>
                  )}
                  <Link
                    href={`/concept-check?exam=${video.slug}`}
                    className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 sm:text-sm"
                  >
                    Take Test →
                  </Link>
                </div>
              </div>
            </div>

            {/* Syllabus & Resources */}
            <div className="grid grid-cols-1 gap-8 bg-slate-50/70 p-6 lg:grid-cols-12 lg:p-8">
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSyllabus(video.youtubeId)}
                    aria-expanded={isSyllabusOpen}
                    aria-controls={syllabusId}
                    className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-slate-300 hover:bg-slate-50"
                  >
                    <span className="truncate text-xs font-bold uppercase tracking-wider text-slate-700">
                      Full chapter syllabus ({video.chapters.length} lessons)
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold text-rose-600">
                      <span className="font-mono text-[11px] font-medium text-slate-500">
                        {doneInVideo}/{video.chapters.length} done
                      </span>
                      <span>{isSyllabusOpen ? "Hide" : "Show"}</span>
                      <svg
                        className={`h-4 w-4 transition-transform duration-200 ${
                          isSyllabusOpen ? "rotate-180" : ""
                        }`}
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </span>
                  </button>

                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={allDoneInVideo}
                      onChange={(e) =>
                        setChaptersChecked(chapterKeys, e.target.checked)
                      }
                      className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
                    />
                    <span>{allDoneInVideo ? "All done" : "Tick all"}</span>
                  </label>
                </div>

                {isSyllabusOpen && (
                  <ul
                    id={syllabusId}
                    className="mt-3 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    {video.chapters.map((ch) => {
                      const key = `${video.youtubeId}:${ch.seconds}`;
                      const done = checkedSet.has(key);
                      return (
                        <li
                          key={key}
                          className={`flex items-center justify-between gap-3 px-4 py-3 text-sm transition ${
                            done ? "bg-emerald-50/50" : "hover:bg-slate-50"
                          }`}
                        >
                          <label className="flex cursor-pointer items-center gap-3">
                            <input
                              type="checkbox"
                              checked={done}
                              onChange={() => toggleChapter(key)}
                              className="h-4 w-4 rounded border-slate-300 accent-emerald-700"
                            />
                            <span className="w-14 shrink-0 font-mono text-xs font-semibold text-rose-600">
                              {ch.time}
                            </span>
                            <span
                              className={
                                done
                                  ? "text-slate-500 line-through"
                                  : "text-slate-800"
                              }
                            >
                              {ch.title}
                            </span>
                          </label>
                          <a
                            href={`${video.watchUrl}&t=${ch.seconds}s`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            Play ↗
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="space-y-6 lg:col-span-5">
                {video.whatYouWillBuild?.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      What you&apos;ll build
                    </h3>
                    <ul className="mt-3 space-y-2 text-sm text-slate-700">
                      {video.whatYouWillBuild.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span
                            className="mt-0.5 text-emerald-600"
                            aria-hidden="true"
                          >
                            ✓
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {video.exercises?.length > 0 && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-rose-700">
                      Practice exercise{video.exercises.length > 1 ? "s" : ""}
                    </h3>
                    <div className="mt-3 space-y-3">
                      {video.exercises.map((ex) => (
                        <div key={ex.id}>
                          <p className="text-sm font-semibold text-slate-900">
                            {ex.id}: {ex.title}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            {ex.prompt}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {video.references?.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Primary sources &amp; docs
                    </h3>
                    <ul className="mt-3 space-y-2">
                      {video.references.map((ref) => (
                        <li key={ref.url}>
                          <a
                            href={ref.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-medium text-slate-700 underline decoration-slate-300 underline-offset-4 transition hover:text-rose-600 hover:decoration-rose-400"
                          >
                            {ref.label} ↗
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {video.companionShort && (
                  <a
                    href={video.companionShort.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-xs font-semibold text-slate-900 transition hover:border-rose-300"
                  >
                    <span>▸ {video.companionShort.title}</span>
                    <span className="text-rose-600">Watch ↗</span>
                  </a>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
