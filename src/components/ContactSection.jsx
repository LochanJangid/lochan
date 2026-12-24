"use client";

import { useState } from "react";

export default function ContactSection({ profile }) {
  const [copied, setCopied] = useState(false);

  const { emailUser, emailDomain, displayObfuscated } = profile.contact;

  function getAddress() {
    return `${emailUser}@${emailDomain}`;
  }

  async function handleCopy() {
    const addr = getAddress();
    try {
      await navigator.clipboard.writeText(addr);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  function handleOpenMail() {
    window.location.href = `mailto:${getAddress()}`;
  }

  return (
    <section
      id="contact"
      aria-label="Contact"
      className="mx-auto max-w-6xl px-6 py-20 md:py-24"
    >
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-8 sm:p-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
            Direct Contact
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Let&apos;s build or talk ML.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#555966] sm:text-base">
            Open to ML / AI engineering roles, work or talk with me personally, collaborating with me on youtube & for any business inquiry.
          </p>

          <div className="mt-7 inline-flex max-w-full flex-col items-center gap-3 rounded-2xl border border-[#171923]/15 bg-white px-5 py-4 shadow-sm sm:flex-row sm:px-6">
            <span className="break-all font-mono text-sm font-semibold text-[#171923] sm:text-base">
              {displayObfuscated}
            </span>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleOpenMail}
              className="ink-button inline-flex items-center gap-2 rounded-lg border border-[#111827] bg-[#111827] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1f2937]"
            >
              <span>Email me</span>
              <span aria-hidden="true">↗</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="ink-button inline-flex items-center gap-2 rounded-lg border border-[#111827]/20 bg-white px-6 py-2.5 text-sm font-semibold text-[#111827] hover:border-[#111827]"
            >
              <span>{copied ? "Copied!" : "Copy email"}</span>
            </button>
          </div>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-6 border-t border-[#171923]/10 pt-6 text-sm font-semibold text-[#555966]">
            <a
              href={profile.youtube.url}
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:text-red-600"
            >
              YouTube ↗
            </a>
            <a
              href={profile.github.url}
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:text-[#171923]"
            >
              GitHub ↗
            </a>
            <a
              href={profile.linkedin.url}
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:text-[#0a66c2]"
            >
              LinkedIn ↗
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
