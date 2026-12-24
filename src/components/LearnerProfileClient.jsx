"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useProgress } from "./ProgressProvider";
import {
  ACHIEVEMENTS,
  EXAM_WEIGHT,
  LEVELS,
  SYLLABUS_WEIGHT,
  computeLevelState,
  decodeShareProfile,
  encodeShareProfile,
} from "../lib/levels";
import HexBadgeCard, { BadgeGlyph } from "./HexBadgeCard";
import { getCurrentIdToken, isFirebaseConfigured } from "../lib/firebaseClient";

function EmptyUserAvatar({ className = "h-16 w-16 text-slate-400" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="32" cy="24" r="11" fill="currentColor" opacity="0.7" />
      <path
        d="M12 56c2-11.5 10.2-18 20-18s18 6.5 20 18"
        fill="currentColor"
        opacity="0.7"
      />
    </svg>
  );
}

function makeHandle(displayName, email) {
  if (email && email.includes("@")) {
    return `@${email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "")}`;
  }
  const slug = (displayName || "learner")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  return `@${slug || "learner"}`;
}

function resizePhotoToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Invalid image format."));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back below
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function SocialIcon({ type }) {
  if (type === "linkedin") {
    return (
      <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
      </svg>
    );
  }
  if (type === "x") {
    return (
      <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  if (type === "github") {
    return (
      <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2z" />
      </svg>
    );
  }
  return (
    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.52 3.55 12 3.55 12 3.55s-7.52 0-9.38.51A3.02 3.02 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.86.51 9.38.51 9.38.51s7.52 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8zM9.6 15.6V8.4l6.27 3.6-6.27 3.6z" />
    </svg>
  );
}

function ProfileBoard({
  isPublic = false,
  displayName,
  handle,
  headline,
  socialLinks = {},
  photoUrl,
  verifiedEmail,
  credentialId,
  issuedDate,
  level,
  levelIndex,
  nextLevel,
  pointsToNext,
  masteryScore,
  syllabusPct,
  examPct,
  chaptersDone,
  totalChapters,
  examsDone,
  totalExams,
  bestExamScore,
  avgExamScore,
  achievements,
  unlockedCount,
  nextBadge,
  promoConsent,
  imageConsent,
  shareUrl,
  onCopyShareLink,
  linkCopied,
  onOpenEdit,
  onPhotoUploadClick,
  idCopied,
  onCopyId,
}) {
  const [imgErr, setImgErr] = useState(false);
  const [badgeFilter, setBadgeFilter] = useState(isPublic ? "earned" : "all");

  useEffect(() => {
    setImgErr(false);
  }, [photoUrl]);

  const activePhoto = !imgErr ? photoUrl : "";

  const filteredAchievements = useMemo(() => {
    if (badgeFilter === "earned") return achievements.filter((a) => a.unlocked);
    if (badgeFilter === "locked") return achievements.filter((a) => !a.unlocked);
    return achievements;
  }, [achievements, badgeFilter]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT SIDEBAR — HackerRank-style Profile Identity Card */}
        <aside className="lg:col-span-4 lg:self-start lg:sticky lg:top-20">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {/* Compact header banner */}
            <div className="relative h-20 bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-900 px-4 pt-3">
              <span className="inline-flex items-center rounded-md bg-white/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm">
                {level.code} · {level.tag}
              </span>
            </div>

            <div className="px-6 pb-6">
              {/* Avatar overlapping banner */}
              <div className="relative -mt-12 flex items-end justify-between">
                <div className="relative h-24 w-24 overflow-hidden rounded-full border-4 border-white bg-slate-100 shadow-md">
                  {activePhoto ? (
                    <img
                      src={activePhoto}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setImgErr(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <EmptyUserAvatar className="h-full w-full p-2 text-slate-400" />
                  )}
                </div>

                {!isPublic && onPhotoUploadClick && (
                  <button
                    type="button"
                    onClick={onPhotoUploadClick}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm transition hover:border-slate-400 hover:text-slate-900"
                  >
                    Change photo
                  </button>
                )}
              </div>

              {/* Name & handle */}
              <div className="mt-4">
                <div className="flex items-center gap-1.5">
                  <h1
                    className="truncate text-2xl font-bold tracking-tight"
                    style={{ color: level.nameColor || "#0f172a" }}
                  >
                    {displayName}
                  </h1>
                  <span
                    title="Verified curriculum record"
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white"
                  >
                    ✓
                  </span>
                </div>
                <p className="font-mono text-xs text-slate-500">{handle}</p>
                {headline ? (
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {headline}
                  </p>
                ) : !isPublic ? (
                  <button
                    type="button"
                    onClick={onOpenEdit}
                    className="mt-2 text-xs font-medium text-slate-400 underline decoration-dashed underline-offset-4 transition hover:text-slate-700"
                  >
                    Add a headline to your profile
                  </button>
                ) : null}

                {(() => {
                  const items = [
                    { key: "linkedin", label: "LinkedIn", url: socialLinks?.linkedin },
                    { key: "x", label: "X", url: socialLinks?.x },
                    { key: "github", label: "GitHub", url: socialLinks?.github },
                    { key: "youtube", label: "YouTube", url: socialLinks?.youtube },
                  ].filter((item) => item.url);
                  if (items.length === 0) {
                    return !isPublic ? (
                      <button
                        type="button"
                        onClick={onOpenEdit}
                        className="mt-2.5 block text-[11px] font-medium text-slate-400 underline decoration-dashed underline-offset-4 transition hover:text-slate-700"
                      >
                        Add LinkedIn, X, GitHub or YouTube links
                      </button>
                    ) : null;
                  }
                  return (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {items.map((item) => (
                        <a
                          key={item.key}
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-white hover:text-slate-900"
                        >
                          <SocialIcon type={item.key} />
                          <span>{item.label}</span>
                        </a>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Rank progress */}
              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    {level.name}
                  </span>
                  <span className="font-mono text-xs font-semibold text-emerald-700">
                    {masteryScore}%
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${level.barClass}`}
                    style={{ width: `${masteryScore}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {nextLevel
                    ? `${pointsToNext}% more mastery to reach ${nextLevel.name}`
                    : "Top rank unlocked — full mastery achieved"}
                </p>
              </div>

              {/* Primary CTA buttons */}
              {!isPublic && (
                <div className="mt-4 flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onOpenEdit}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:border-slate-900 hover:bg-slate-50"
                    >
                      Edit Profile
                    </button>
                    <button
                      type="button"
                      onClick={onCopyShareLink}
                      className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      {linkCopied ? "Link Copied ✓" : "Share Profile"}
                    </button>
                  </div>
                  {shareUrl && (
                    <a
                      href={shareUrl}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-center text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
                    >
                      Preview public profile ↗
                    </a>
                  )}
                </div>
              )}

              {/* About / Metadata list */}
              <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-xs">
                {credentialId && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Record ID</span>
                    <button
                      type="button"
                      onClick={() => onCopyId(credentialId)}
                      className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800 transition hover:bg-slate-200"
                      title="Copy Record ID"
                    >
                      {idCopied ? "Copied ✓" : credentialId}
                    </button>
                  </div>
                )}

                {!isPublic && verifiedEmail && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Email</span>
                    <span className="truncate font-medium text-slate-800">
                      {verifiedEmail}
                    </span>
                  </div>
                )}

                {issuedDate && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">
                      {isPublic ? "Shared" : "Updated"}
                    </span>
                    <span className="font-mono text-[11px] text-slate-700">
                      {issuedDate}
                    </span>
                  </div>
                )}
              </div>

              {/* Subtle consent badges (owner view only) */}
              {!isPublic && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={onOpenEdit}
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                      promoConsent
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-400"
                    }`}
                  >
                    Email updates: {promoConsent ? "On" : "Off"}
                  </button>
                  <button
                    type="button"
                    onClick={onOpenEdit}
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                      imageConsent
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-400"
                    }`}
                  >
                    Showcase: {imageConsent ? "Allowed" : "Off"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* RIGHT MAIN COLUMN — Stats, Hex Badges, Progress, Roadmap */}
        <div className="space-y-6 lg:col-span-8">
          {/* 4-Tile KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Rank
              </p>
              <p className="mt-1 text-xl font-bold tracking-tight text-slate-900">
                {level.name}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                {level.code} · {level.tag}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Mastery
              </p>
              <p className="mt-1 text-xl font-bold tracking-tight text-emerald-700">
                {masteryScore}%
              </p>
              <p className="text-[11px] text-slate-500">Weighted score</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Badges
              </p>
              <p className="mt-1 text-xl font-bold tracking-tight text-slate-900">
                {unlockedCount}
                <span className="text-sm font-normal text-slate-400">
                  /{achievements.length}
                </span>
              </p>
              <p className="text-[11px] text-slate-500">Unlocked</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Best Score
              </p>
              <p className="mt-1 text-xl font-bold tracking-tight text-slate-900">
                {examsDone > 0 ? `${bestExamScore}%` : "—"}
              </p>
              <p className="text-[11px] text-slate-500">
                {examsDone}/{totalExams} tests done
              </p>
            </div>
          </div>

          {/* Next Badge Focus Card — Zeigarnik / Near-Miss nudge (owner view only) */}
          {!isPublic && nextBadge && (
            <div className="relative overflow-hidden rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-slate-50 p-5 shadow-sm">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-amber-300 shadow-sm">
                    <BadgeGlyph name="flame" className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                        Next badge · {nextBadge.progressPct}% done
                      </span>
                      <span className="rounded-full border border-emerald-200 bg-white px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-slate-600">
                        {nextBadge.rarity}
                      </span>
                    </div>
                    <h2 className="mt-0.5 text-base font-bold text-slate-900">
                      {nextBadge.title}
                    </h2>
                    <p className="text-xs text-slate-600">
                      {nextBadge.criterion}
                    </p>
                    <div className="mt-2.5 flex items-center gap-2.5">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                          style={{
                            width: `${Math.max(
                              nextBadge.progressPct,
                              nextBadge.progressPct > 0 ? 5 : 2
                            )}%`,
                          }}
                        />
                      </div>
                      <span className="shrink-0 font-mono text-[10px] font-semibold text-slate-700">
                        {nextBadge.progressLabel}
                      </span>
                    </div>
                  </div>
                </div>
                <Link
                  href={nextBadge.ctaHref || "/#playlists"}
                  className="shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  {nextBadge.ctaLabel || "Earn badge →"}
                </Link>
              </div>
            </div>
          )}

          {/* Badges Card (HackerRank-style Hexagonal Badges) */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <BadgeGlyph name="medal" className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Badges
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {unlockedCount} of {achievements.length} achievements earned
                  </p>
                </div>
              </div>

              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                {(isPublic
                  ? [
                      { key: "earned", label: `Earned (${unlockedCount})` },
                      { key: "all", label: "All" },
                    ]
                  : [
                      { key: "all", label: "All" },
                      { key: "earned", label: `Earned (${unlockedCount})` },
                      {
                        key: "locked",
                        label: `Locked (${achievements.length - unlockedCount})`,
                      },
                    ]
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setBadgeFilter(tab.key)}
                    className={`rounded-md px-2.5 py-1 transition ${
                      badgeFilter === tab.key
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredAchievements.length > 0 ? (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {filteredAchievements.map((ach) => (
                  <HexBadgeCard
                    key={ach.id}
                    ach={ach}
                    unlocked={Boolean(ach.unlocked)}
                    showProgress={!isPublic}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-xs text-slate-500">
                {badgeFilter === "earned"
                  ? "No badges earned yet — complete a lesson or test to unlock your first badge."
                  : "Every badge unlocked — amazing work."}
              </div>
            )}
          </div>

          {/* Progress & Mastery Breakdown Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <BadgeGlyph name="layers" className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Curriculum Progress
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Mastery = {SYLLABUS_WEIGHT}% lessons + {EXAM_WEIGHT}% tests
                  </p>
                </div>
              </div>
              {!isPublic && (
                <Link
                  href="/#playlists"
                  className="text-xs font-semibold text-emerald-700 transition hover:text-emerald-800"
                >
                  Continue learning →
                </Link>
              )}
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    Syllabus Lessons ({SYLLABUS_WEIGHT}% weight)
                  </span>
                  <span className="font-mono text-slate-600">
                    {chaptersDone}/{totalChapters} ({syllabusPct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                    style={{ width: `${syllabusPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    Concept-Check Tests ({EXAM_WEIGHT}% weight)
                  </span>
                  <span className="font-mono text-slate-600">
                    {examsDone}/{totalExams}
                    {avgExamScore !== null && examsDone > 0
                      ? ` · Avg ${avgExamScore}%`
                      : ` (${examPct}%)`}
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-slate-900 transition-all duration-500"
                    style={{ width: `${examPct}%` }}
                  />
                </div>
              </div>
            </div>

            {!isPublic && (
              <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <Link
                  href="/#playlists"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
                >
                  Syllabus &amp; Videos
                </Link>
                <Link
                  href="/concept-check"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
                >
                  Concept-Check Tests
                </Link>
                <Link
                  href="/lab"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
                >
                  Interactive Labs
                </Link>
              </div>
            )}
          </div>

          {/* Level Roadmap Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                  <BadgeGlyph name="trophy" className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Level Roadmap
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {nextLevel
                      ? `Currently ${level.name} — ${pointsToNext}% away from ${nextLevel.name}`
                      : "Highest level achieved — Master (Distinction)"}
                  </p>
                </div>
              </div>
            </div>

            <ol className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-5">
              {LEVELS.map((lvl, idx) => {
                const isCurrent = idx === levelIndex;
                const isUnlocked = idx <= levelIndex;
                return (
                  <li
                    key={lvl.id}
                    className={`relative rounded-xl border p-3 transition ${
                      isCurrent
                        ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                        : isUnlocked
                          ? "border-emerald-200 bg-emerald-50/60 text-slate-900"
                          : "border-slate-200 bg-slate-50/70 text-slate-400"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`font-mono text-[9px] font-bold uppercase tracking-wider ${
                          isCurrent
                            ? "text-emerald-300"
                            : isUnlocked
                              ? "text-emerald-700"
                              : "text-slate-400"
                        }`}
                      >
                        {lvl.code}
                      </span>
                      {isUnlocked && (
                        <span
                          className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${
                            isCurrent
                              ? "bg-emerald-500 text-white"
                              : "bg-emerald-600 text-white"
                          }`}
                        >
                          ✓
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-bold leading-tight">
                      {lvl.name}
                    </p>
                    <p
                      className={`mt-0.5 text-[10px] font-medium ${
                        isCurrent
                          ? "text-slate-300"
                          : isUnlocked
                            ? "text-slate-600"
                            : "text-slate-400"
                      }`}
                    >
                      {lvl.tag}
                    </p>
                    <p
                      className={`mt-2 font-mono text-[10px] font-semibold ${
                        isCurrent
                          ? "text-white"
                          : isUnlocked
                            ? "text-emerald-700"
                            : "text-slate-400"
                      }`}
                    >
                      {lvl.minScore}%+
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>

          <p className="px-1 text-[11px] leading-relaxed text-slate-500">
            Self-tracked curriculum profile on Lochan Jangid&apos;s
            First-Principles ML &amp; Deep Learning track (not an accredited
            degree or third-party certification).
            {!isPublic
              ? " Your private email and consent preferences are never embedded in shareable links."
              : ""}
          </p>
        </div>
      </div>
    </section>
  );
}

export default function LearnerProfileClient() {
  const searchParams = useSearchParams();
  const viewToken = searchParams.get("view");
  const {
    progress,
    hydrated,
    user,
    isFirebaseConfigured,
    authError,
    loginWithGoogle,
    updateLearnerProfile,
  } = useProgress();

  const fileInputRef = useRef(null);
  const [displayName, setDisplayName] = useState("");
  const [headline, setHeadline] = useState("");
  const [email, setEmail] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [xUrl, setXUrl] = useState("");
  const [github, setGithub] = useState("");
  const [youtube, setYoutube] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState("");
  const [promoConsent, setPromoConsent] = useState(false);
  const [imageConsent, setImageConsent] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [linkCopied, setLinkCopied] = useState(false);
  const [idCopied, setIdCopied] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const sharedData = useMemo(
    () => (viewToken ? decodeShareProfile(viewToken) : null),
    [viewToken]
  );

  useEffect(() => {
    if (!hydrated || initialized) return;
    const p = progress.profile || {};
    setDisplayName(p.displayName || user?.displayName || "");
    setHeadline(p.headline || "");
    setEmail(p.email || user?.email || "");
    setLinkedin(p.linkedin || "");
    setXUrl(p.x || "");
    setGithub(p.github || "");
    setYoutube(p.youtube || "");
    setPhotoDataUrl(p.photoDataUrl || "");
    setPromoConsent(Boolean(p.promoConsent));
    setImageConsent(Boolean(p.imageConsent));
    setInitialized(true);
  }, [hydrated, initialized, progress.profile, user]);

  useEffect(() => {
    if (!editOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setEditOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [editOpen]);

  const effectiveProfile = useMemo(
    () => ({
      ...progress.profile,
      displayName: displayName || progress.profile?.displayName || "",
      photoDataUrl: photoDataUrl || progress.profile?.photoDataUrl || "",
    }),
    [progress.profile, displayName, photoDataUrl]
  );

  const state = useMemo(
    () => computeLevelState({ ...progress, profile: effectiveProfile }, user),
    [progress, effectiveProfile, user]
  );

  const activePhoto = photoDataUrl || user?.photoURL || "";
  const activeName =
    displayName.trim() ||
    user?.displayName ||
    user?.email?.split("@")[0] ||
    "Learner";
  const handle = makeHandle(activeName, user?.email || email);

  const sharePhotoUrl =
    progress.profile?.avatarUrl || user?.photoURL || "";

  const shareUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    const token = encodeShareProfile({
      state,
      displayName: activeName,
      headline: headline.trim(),
      photoUrl: sharePhotoUrl
        ? sharePhotoUrl.startsWith("/")
          ? `${window.location.origin}${sharePhotoUrl}`
          : sharePhotoUrl
        : "",
      socialLinks: {
        linkedin: progress.profile?.linkedin || linkedin,
        x: progress.profile?.x || xUrl,
        github: progress.profile?.github || github,
        youtube: progress.profile?.youtube || youtube,
      },
    });
    return `${window.location.origin}/profile?view=${token}`;
  }, [
    state,
    activeName,
    headline,
    sharePhotoUrl,
    progress.profile?.linkedin,
    progress.profile?.x,
    progress.profile?.github,
    progress.profile?.youtube,
    linkedin,
    xUrl,
    github,
    youtube,
  ]);

  const avatarSyncRef = useRef("");

  // Automatically host an uploaded photoDataUrl at /api/avatar/<uid> so share links always show the user's photo
  useEffect(() => {
    if (!hydrated || !user?.uid || !photoDataUrl) return;
    if (progress.profile?.avatarUrl && avatarSyncRef.current === photoDataUrl) {
      return;
    }
    if (avatarSyncRef.current === photoDataUrl) return;
    avatarSyncRef.current = photoDataUrl;
    let cancelled = false;
    (async () => {
      try {
        const headers = {
          "Content-Type": "application/json",
          "x-actor-id": user.uid,
        };
        if (isFirebaseConfigured) {
          const idToken = await getCurrentIdToken();
          if (idToken) headers["Authorization"] = `Bearer ${idToken}`;
        }
        const res = await fetch("/api/avatar", {
          method: "POST",
          headers,
          body: JSON.stringify({ uid: user.uid, dataUrl: photoDataUrl }),
        });
        if (!res.ok) return;
        const data = await res.json();
        const isEphemeral =
          data?.storage === "local" &&
          typeof window !== "undefined" &&
          !window.location.hostname.includes("localhost") &&
          !window.location.hostname.includes("127.0.0.1");
        if (isEphemeral) {
          if (progress.profile?.avatarUrl) {
            await updateLearnerProfile({ avatarUrl: "" });
          }
          return;
        }
        if (!cancelled && data?.avatarUrl && data.avatarUrl !== progress.profile?.avatarUrl) {
          await updateLearnerProfile({ avatarUrl: data.avatarUrl });
        }
      } catch {
        // non-fatal — will retry on next upload/save
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, user?.uid, photoDataUrl, progress.profile?.avatarUrl, updateLearnerProfile]);

  async function handleCopyId(id) {
    const ok = await copyText(id);
    if (ok) {
      setIdCopied(true);
      setTimeout(() => setIdCopied(false), 2200);
    }
  }

  // Public shareable profile view (?view=...)
  if (viewToken) {
    if (!sharedData) {
      return (
        <section className="mx-auto max-w-2xl px-6 py-16 text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            Invalid or incomplete profile link
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            This share link could not be decoded. Ask the learner to generate a
            fresh link from their profile page.
          </p>
          <Link
            href="/profile"
            className="btn-primary mt-6 inline-flex items-center rounded-lg px-5 py-2.5 text-sm font-semibold"
          >
            Go to your profile
          </Link>
        </section>
      );
    }

    const unlockedSet = new Set(sharedData.achievements.map((a) => a.id));
    const publicAchievements = ACHIEVEMENTS.map((a) => ({
      ...a,
      unlocked: unlockedSet.has(a.id),
    }));
    const publicLevelIdx = Math.max(
      0,
      LEVELS.findIndex((l) => l.id === sharedData.level.id)
    );
    const publicNext = LEVELS[publicLevelIdx + 1] || null;
    const publicSyllabusPct =
      sharedData.totalChapters > 0
        ? Math.min(
            100,
            Math.round(
              (sharedData.chaptersDone / sharedData.totalChapters) * 100
            )
          )
        : 0;
    const publicExamPct =
      sharedData.totalExams > 0
        ? Math.min(
            100,
            Math.round((sharedData.examsDone / sharedData.totalExams) * 100)
          )
        : 0;

    return (
      <ProfileBoard
        isPublic
        displayName={sharedData.displayName}
        handle={makeHandle(sharedData.displayName, "")}
        headline={sharedData.headline}
        socialLinks={sharedData.socialLinks}
        photoUrl={sharedData.photoUrl}
        credentialId={sharedData.credentialId}
        issuedDate={sharedData.issuedDate}
        level={sharedData.level}
        levelIndex={publicLevelIdx}
        nextLevel={publicNext}
        pointsToNext={
          publicNext ? Math.max(0, publicNext.minScore - sharedData.masteryScore) : 0
        }
        masteryScore={sharedData.masteryScore}
        syllabusPct={publicSyllabusPct}
        examPct={publicExamPct}
        chaptersDone={sharedData.chaptersDone}
        totalChapters={sharedData.totalChapters}
        examsDone={sharedData.examsDone}
        totalExams={sharedData.totalExams}
        bestExamScore={sharedData.bestExamScore}
        avgExamScore={null}
        achievements={publicAchievements}
        unlockedCount={sharedData.achievements.length}
        idCopied={idCopied}
        onCopyId={handleCopyId}
      />
    );
  }

  // Signed-out gate
  if (hydrated && !user) {
    return (
      <section className="mx-auto max-w-xl px-6 py-16 md:py-20">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <BadgeGlyph name="trophy" className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Build your learner profile
          </h1>
          <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-slate-600">
            Sign in with Google to track lessons and tests, unlock badges, climb
            from Explorer to Master, and share a public profile link.
          </p>

          <button
            type="button"
            onClick={loginWithGoogle}
            disabled={!isFirebaseConfigured}
            className="mt-7 inline-flex items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-900 shadow-sm transition hover:border-slate-900 hover:shadow disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.83z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24z" />
              <path fill="#FBBC05" d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.27a12 12 0 0 0 0 10.8l4.01-3.1z" />
              <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.6l4.01 3.1C6.23 6.86 8.88 4.75 12 4.75z" />
            </svg>
            <span>Continue with Google</span>
          </button>

          {!isFirebaseConfigured && (
            <p className="mt-4 text-xs text-amber-800">
              Google Sign-In is not configured yet in <code>.env.local</code>.
            </p>
          )}
          {authError && (
            <p className="mt-3 text-xs font-medium text-rose-600">
              {authError}
            </p>
          )}

          <p className="mt-6 text-[11px] text-slate-500">
            Review optional email &amp; showcase settings anytime in{" "}
            <Link href="/terms" className="underline underline-offset-4 hover:text-slate-900">
              Terms &amp; Consent
            </Link>
            .
          </p>
        </div>
      </section>
    );
  }

  async function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError("");
    if (!file.type.startsWith("image/")) {
      setPhotoError("Please select a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setPhotoError("Please choose an image smaller than 6 MB.");
      return;
    }
    try {
      const dataUrl = await resizePhotoToDataUrl(file);
      setPhotoDataUrl(dataUrl);
      let uploadedAvatarUrl = "";
      if (user?.uid) {
        try {
          const headers = {
            "Content-Type": "application/json",
            "x-actor-id": user.uid,
          };
          if (isFirebaseConfigured) {
            const idToken = await getCurrentIdToken();
            if (idToken) headers["Authorization"] = `Bearer ${idToken}`;
          }
          const res = await fetch("/api/avatar", {
            method: "POST",
            headers,
            body: JSON.stringify({ uid: user.uid, dataUrl }),
          });
          if (res.ok) {
            const json = await res.json();
            const isEphemeral =
              json?.storage === "local" &&
              typeof window !== "undefined" &&
              !window.location.hostname.includes("localhost") &&
              !window.location.hostname.includes("127.0.0.1");
            uploadedAvatarUrl = isEphemeral ? "" : json?.avatarUrl || "";
          }
        } catch {
          // fall back to background sync effect
        }
      }
      avatarSyncRef.current = uploadedAvatarUrl ? dataUrl : "";
      await updateLearnerProfile({
        photoDataUrl: dataUrl,
        avatarUrl: uploadedAvatarUrl || progress.profile?.avatarUrl || "",
      });
      setSaveMessage("Profile photo updated.");
      setTimeout(() => setSaveMessage(""), 3000);
    } catch (err) {
      setPhotoError(err?.message || "Failed to process image.");
    }
  }

  async function handleRemovePhoto() {
    setPhotoDataUrl("");
    avatarSyncRef.current = "";
    if (fileInputRef.current) fileInputRef.current.value = "";
    await updateLearnerProfile({ photoDataUrl: "", avatarUrl: "" });
    setSaveMessage("Uploaded photo removed.");
    setTimeout(() => setSaveMessage(""), 2600);
  }

  async function handleSave(e) {
    e.preventDefault();
    const saved = await updateLearnerProfile({
      displayName: displayName.trim(),
      headline: headline.trim(),
      email: user?.email || email.trim(),
      linkedin: linkedin.trim(),
      x: xUrl.trim(),
      github: github.trim(),
      youtube: youtube.trim(),
      photoDataUrl,
      promoConsent,
      imageConsent,
    });
    if (saved) {
      setLinkedin(saved.linkedin || "");
      setXUrl(saved.x || "");
      setGithub(saved.github || "");
      setYoutube(saved.youtube || "");
      setSaveMessage("Profile saved.");
      setTimeout(() => {
        setSaveMessage("");
        setEditOpen(false);
      }, 900);
    }
  }

  async function handleCopyShareLink() {
    if (!shareUrl) return;
    const ok = await copyText(shareUrl);
    if (ok) {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2600);
    }
  }

  return (
    <>
      {/* Hidden photo input triggered by both avatar button and Edit Profile modal */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handlePhotoChange}
        className="sr-only"
        aria-label="Upload profile photo"
      />

      {/* Subtle status toast */}
      {saveMessage && !editOpen && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
        >
          {saveMessage}
        </div>
      )}

      <ProfileBoard
        displayName={activeName}
        handle={handle}
        headline={headline}
        socialLinks={{
          linkedin: progress.profile?.linkedin || linkedin,
          x: progress.profile?.x || xUrl,
          github: progress.profile?.github || github,
          youtube: progress.profile?.youtube || youtube,
        }}
        photoUrl={activePhoto}
        verifiedEmail={user?.email || email}
        credentialId={state.credentialId}
        issuedDate={
          progress.profile?.consentAt
            ? new Date(progress.profile.consentAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : null
        }
        level={state.currentLevel}
        levelIndex={state.currentIndex}
        nextLevel={state.nextLevel}
        pointsToNext={state.pointsToNext}
        masteryScore={state.masteryScore}
        syllabusPct={state.syllabusPct}
        examPct={state.examPct}
        chaptersDone={state.chaptersDone}
        totalChapters={state.totalChapters}
        examsDone={state.examsDone}
        totalExams={state.totalExams}
        bestExamScore={state.bestExamScore}
        avgExamScore={state.avgExamScore}
        achievements={state.achievements}
        unlockedCount={state.unlockedAchievements.length}
        nextBadge={state.nextBadge}
        promoConsent={promoConsent}
        imageConsent={imageConsent}
        shareUrl={shareUrl}
        onCopyShareLink={handleCopyShareLink}
        linkCopied={linkCopied}
        onOpenEdit={() => setEditOpen(true)}
        onPhotoUploadClick={() => fileInputRef.current?.click()}
        idCopied={idCopied}
        onCopyId={handleCopyId}
      />

      {/* Edit Profile & Consent Modal */}
      {editOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit profile"
          onClick={() => setEditOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="my-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Edit Profile
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Update your public display details, photo, and optional
                  permissions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close edit profile"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-sm text-slate-500 transition hover:border-slate-400 hover:text-slate-900"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-slate-200 bg-slate-100">
                {activePhoto ? (
                  <img
                    src={activePhoto}
                    alt={activeName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <EmptyUserAvatar className="h-12 w-12 text-slate-400" />
                )}
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    {photoDataUrl ? "Change photo" : "Upload photo"}
                  </button>
                  {photoDataUrl && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-400 hover:text-rose-600"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  PNG, JPG, or WebP (max 6 MB, resized locally to 256×256).
                </p>
                {photoError && (
                  <p className="text-xs font-medium text-rose-600">
                    {photoError}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-display-name"
                  className="text-xs font-semibold text-slate-700"
                >
                  Full name
                </label>
                <input
                  id="profile-display-name"
                  type="text"
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your full name"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-email"
                  className="text-xs font-semibold text-slate-700"
                >
                  Google Email{" "}
                  <span className="font-normal text-emerald-700">(verified)</span>
                </label>
                <input
                  id="profile-email"
                  type="email"
                  readOnly
                  value={user?.email || email}
                  className="mt-1.5 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4">
              <label
                htmlFor="profile-headline"
                className="text-xs font-semibold text-slate-700"
              >
                Headline
              </label>
              <input
                id="profile-headline"
                type="text"
                maxLength={120}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g., Learning ML & Deep Learning from first principles"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-xs font-bold text-slate-800">
                Social &amp; Account Links{" "}
                <span className="font-normal text-slate-400">(optional)</span>
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-linkedin"
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                  >
                    <SocialIcon type="linkedin" />
                    <span>LinkedIn</span>
                  </label>
                  <input
                    id="profile-linkedin"
                    type="text"
                    maxLength={240}
                    value={linkedin}
                    onChange={(e) => setLinkedin(e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="profile-x"
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                  >
                    <SocialIcon type="x" />
                    <span>X (Twitter)</span>
                  </label>
                  <input
                    id="profile-x"
                    type="text"
                    maxLength={240}
                    value={xUrl}
                    onChange={(e) => setXUrl(e.target.value)}
                    placeholder="https://x.com/username"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="profile-github"
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                  >
                    <SocialIcon type="github" />
                    <span>GitHub</span>
                  </label>
                  <input
                    id="profile-github"
                    type="text"
                    maxLength={240}
                    value={github}
                    onChange={(e) => setGithub(e.target.value)}
                    placeholder="https://github.com/username"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="profile-youtube"
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                  >
                    <SocialIcon type="youtube" />
                    <span>YouTube</span>
                  </label>
                  <input
                    id="profile-youtube"
                    type="text"
                    maxLength={240}
                    value={youtube}
                    onChange={(e) => setYoutube(e.target.value)}
                    placeholder="https://youtube.com/@channel"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
              <p className="text-xs font-bold text-slate-800">
                Optional Permissions{" "}
                <Link
                  href="/terms"
                  className="ml-1 font-medium text-rose-600 underline decoration-rose-200 underline-offset-4 hover:text-rose-700"
                >
                  Terms &amp; Consent
                </Link>
              </p>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700 transition hover:border-slate-300">
                <input
                  type="checkbox"
                  checked={promoConsent}
                  onChange={(e) => setPromoConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-emerald-600"
                />
                <span>
                  <strong className="text-slate-900">Email updates:</strong>{" "}
                  Allow lecture announcements and curriculum updates to your
                  email.
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700 transition hover:border-slate-300">
                <input
                  type="checkbox"
                  checked={imageConsent}
                  onChange={(e) => setImageConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-emerald-600"
                />
                <span>
                  <strong className="text-slate-900">
                    Showcase permission:
                  </strong>{" "}
                  Allow your name and photo on certificates, shared profile
                  links, and learner highlights.
                </span>
              </label>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <span className="text-xs font-semibold text-emerald-700">
                {saveMessage}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  Save changes
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
