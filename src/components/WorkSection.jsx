"use client";

import { useState } from "react";

const CATEGORIES = ["All", "From Scratch", "AI Systems", "Tools"];

export default function WorkSection({ projects, github }) {
  const [active, setActive] = useState("All");

  const visible =
    active === "All"
      ? projects
      : projects.filter((p) => p.category === active);

  return (
    <section
      id="work"
      aria-label="Selected Projects"
      className="mx-auto max-w-6xl px-6 py-16 md:py-20"
    >
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
            Open-Source Proof of Work
          </p>
          <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Built &amp; shipped in public
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[#4b5563] sm:text-base">
            From minimal transformers and Python packages to live web apps—every
            repo is public so you can inspect how I actually write code.
          </p>
        </div>

        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Filter projects"
        >
          {CATEGORIES.map((cat) => {
            const isActive = cat === active;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActive(cat)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? "border-[#171923] bg-[#171923] text-white"
                    : "border-[#171923]/15 bg-white text-[#555966] hover:border-[#171923]/40 hover:text-[#171923]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((project) => (
          <article
            key={project.slug}
            className="notebook-card notebook-card-hover flex flex-col justify-between rounded-2xl p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-medium text-[#555966]">
                  {project.category}
                </span>
                {project.highlight && (
                  <span className="rounded-full border border-[#171923]/10 bg-[#faf9f5] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#171923]">
                    {project.highlight}
                  </span>
                )}
              </div>

              <h3 className="mt-3 text-base font-bold text-[#171923]">
                {project.title}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-[#555966]">
                {project.summary}
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {project.tech.map((t) => (
                  <span
                    key={t}
                    className="rounded-md bg-[#f4f1ea] px-2 py-0.5 font-mono text-[10px] text-[#555966]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3 border-t border-[#171923]/8 pt-3 text-xs font-semibold">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-red-600 transition hover:text-red-800"
                >
                  Live ↗
                </a>
              )}
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#171923] transition hover:text-[#555966]"
              >
                GitHub ↗
              </a>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-8 text-center">
        <a
          href={github.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-[#171923]/15 bg-white px-5 py-2.5 text-xs font-semibold text-[#171923] transition hover:border-[#171923]"
        >
          <span>See all {github.publicRepos} repositories on GitHub</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </section>
  );
}
