"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useProgress } from "./ProgressProvider";
import {
  ACHIEVEMENTS,
  LEVELS,
  TOTAL_CHAPTERS,
  TOTAL_EXAMS,
  buildLinkedInAddCertUrl,
  computeLevelState,
  decodeShareProfile,
} from "../lib/levels";
import { loadPublicCertificate } from "../lib/firebaseClient";
import { SITE_URL } from "../lib/siteConfig";
import HexBadgeCard from "./HexBadgeCard";

function EmptyAvatar() {
  return (
    <svg className="h-16 w-16 text-[#b5aea0]" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="24" r="11" fill="currentColor" opacity="0.7" />
      <path d="M12 56c2-11.5 10.2-18 20-18s18 6.5 20 18" fill="currentColor" opacity="0.7" />
    </svg>
  );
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

export default function VerifyCredentialClient({ certId }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const viewToken = searchParams.get("view");
  const { progress, hydrated, user } = useProgress();

  const [lookupInput, setLookupInput] = useState(certId || "");
  const [cloudRecord, setCloudRecord] = useState(null);
  const [cloudChecked, setCloudChecked] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const normalizedId = (certId || "").trim().toUpperCase();

  const tokenData = useMemo(
    () => (viewToken ? decodeShareProfile(viewToken) : null),
    [viewToken]
  );

  const tokenIdMatches = Boolean(
    tokenData &&
      normalizedId &&
      tokenData.credentialId.toUpperCase() === normalizedId
  );

  const localState = useMemo(
    () => computeLevelState(progress, user),
    [progress, user]
  );

  const matchesLocalOwner = Boolean(
    hydrated &&
      user &&
      normalizedId &&
      localState.credentialId.toUpperCase() === normalizedId
  );

  // If no matching URL token was supplied, try optional public Firestore lookup
  useEffect(() => {
    if (!normalizedId || tokenIdMatches) {
      setCloudChecked(true);
      return;
    }
    let cancelled = false;
    loadPublicCertificate(normalizedId).then((rec) => {
      if (cancelled) return;
      if (rec) setCloudRecord(rec);
      setCloudChecked(true);
    });
    return () => {
      cancelled = true;
    };
  }, [normalizedId, tokenIdMatches]);

  // Resolve verified record in strict priority order
  const resolved = useMemo(() => {
    if (tokenIdMatches && tokenData) {
      return {
        source: "Verified signed URL snapshot",
        ...tokenData,
      };
    }
    if (cloudRecord) {
      const level =
        LEVELS.find((l) => l.id === cloudRecord.levelId) || LEVELS[0];
      const allowed = new Set(
        Array.isArray(cloudRecord.achievementIds) ? cloudRecord.achievementIds : []
      );
      return {
        source: "Verified public cloud record",
        displayName: cloudRecord.displayName || "Scholar",
        headline: cloudRecord.headline || "",
        photoUrl: cloudRecord.photoUrl || "",
        level,
        masteryScore: cloudRecord.masteryScore || 0,
        chaptersDone: cloudRecord.chaptersDone || 0,
        totalChapters: TOTAL_CHAPTERS,
        examsDone: cloudRecord.examsDone || 0,
        totalExams: TOTAL_EXAMS,
        bestExamScore: cloudRecord.bestExamScore || 0,
        achievements: ACHIEVEMENTS.filter((a) => allowed.has(a.id)),
        credentialId: cloudRecord.credentialId || normalizedId,
        issuedDate: cloudRecord.issuedDate || "",
      };
    }
    if (matchesLocalOwner) {
      return {
        source: "Your active Google account record",
        displayName:
          progress?.profile?.displayName?.trim() ||
          user?.displayName ||
          user?.email?.split("@")[0] ||
          "Scholar",
        headline: progress?.profile?.headline || "",
        photoUrl: progress?.profile?.photoDataUrl || user?.photoURL || "",
        level: localState.currentLevel,
        masteryScore: localState.masteryScore,
        chaptersDone: localState.chaptersDone,
        totalChapters: localState.totalChapters,
        examsDone: localState.examsDone,
        totalExams: localState.totalExams,
        bestExamScore: localState.bestExamScore,
        achievements: localState.unlockedAchievements,
        credentialId: localState.credentialId,
        issuedDate: new Date().toISOString().slice(0, 10),
      };
    }
    return null;
  }, [
    tokenIdMatches,
    tokenData,
    cloudRecord,
    matchesLocalOwner,
    progress,
    user,
    localState,
    normalizedId,
  ]);

  const tokenMismatch = Boolean(tokenData && normalizedId && !tokenIdMatches);

  function handleLookupSubmit(e) {
    e.preventDefault();
    const raw = lookupInput.trim();
    if (!raw) return;
    // Allow pasting a full verification URL or a bare Certificate ID
    if (raw.includes("/verify/")) {
      try {
        const u = new URL(raw);
        router.push(`${u.pathname}${u.search}`);
        return;
      } catch {
        // Fall through to ID parsing
      }
    }
    router.push(`/verify/${encodeURIComponent(raw.toUpperCase())}`);
  }

  async function handleCopyUrl() {
    if (typeof window === "undefined") return;
    const ok = await copyText(window.location.href);
    if (ok) {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2400);
    }
  }

  async function handleCopyId(id) {
    const ok = await copyText(id);
    if (ok) {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2400);
    }
  }

  const verifyUrl =
    typeof window !== "undefined" ? window.location.href : `${SITE_URL}/verify/${normalizedId}`;

  return (
    <section className="mx-auto max-w-4xl px-6 py-12 md:py-16">
      {/* Verification Lookup Bar */}
      <form
        onSubmit={handleLookupSubmit}
        className="mb-8 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label
            htmlFor="verify-id-input"
            className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-600"
          >
            Verify a Certificate ID or URL
          </label>
          <input
            id="verify-id-input"
            type="text"
            value={lookupInput}
            onChange={(e) => setLookupInput(e.target.value)}
            placeholder="e.g. LJ-MLDL-2026-4812 or full verification link"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          Verify
        </button>
      </form>

      {/* Tampered / mismatched ID warning */}
      {tokenMismatch && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 p-6 text-rose-900">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-rose-700">
            Verification Mismatch
          </p>
          <h2 className="mt-1 font-serif text-xl font-bold">
            Certificate ID does not match record payload
          </h2>
          <p className="mt-2 text-sm">
            The URL requests <code className="font-mono font-semibold">{normalizedId}</code>,
            but the attached credential payload belongs to{" "}
            <code className="font-mono font-semibold">
              {tokenData.credentialId}
            </code>
            .
          </p>
          <Link
            href={`/verify/${encodeURIComponent(tokenData.credentialId)}?view=${encodeURIComponent(viewToken)}`}
            className="mt-4 inline-flex items-center rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
          >
            Open matching record →
          </Link>
        </div>
      )}

      {/* Verified Credential View */}
      {resolved && !tokenMismatch && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-5 py-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">
                ✓
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                  Credential Record Verified
                </p>
                <p className="text-[11px] text-emerald-800">{resolved.source}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleCopyId(resolved.credentialId)}
              className="rounded-md border border-emerald-300 bg-white px-3 py-1 font-mono text-[11px] font-semibold text-emerald-900 transition hover:border-emerald-600"
            >
              {copiedId ? "ID Copied ✓" : resolved.credentialId}
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#d4cfc4] bg-gradient-to-br from-[#fdfcf9] to-[#f6f3ec] p-8 shadow-sm sm:p-10">
            <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#c8beaa] bg-[#ece8de] shadow-sm">
                {resolved.photoUrl && !imgFailed ? (
                  <img
                    src={resolved.photoUrl}
                    alt={resolved.displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <EmptyAvatar />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
                  {resolved.level.code} · {resolved.level.name}
                </p>
                <h1
                  className="mt-1 font-serif text-3xl font-bold tracking-tight sm:text-4xl"
                  style={{ color: resolved.level.nameColor || "#1c1917" }}
                >
                  {resolved.displayName}
                </h1>
                {resolved.headline && (
                  <p className="mt-1 text-sm text-stone-600">
                    {resolved.headline}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide ${resolved.level.pillClass}`}
                  >
                    {resolved.level.tag}
                  </span>
                  <span className="font-mono text-[11px] text-stone-600">
                    {resolved.masteryScore}% Curriculum Mastery
                  </span>
                  {resolved.issuedDate && (
                    <span className="font-mono text-[11px] text-stone-400">
                      · Issued {resolved.issuedDate}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <dl className="mt-8 grid grid-cols-2 divide-y divide-[#e2ddd2] rounded-xl border border-[#e2ddd2] bg-white/85 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="px-4 py-3">
                <dt className="font-mono text-[9px] font-semibold uppercase tracking-wider text-stone-500">
                  Certificate ID
                </dt>
                <dd className="mt-0.5 font-mono text-xs font-bold text-stone-900">
                  {resolved.credentialId}
                </dd>
              </div>
              <div className="px-4 py-3">
                <dt className="font-mono text-[9px] font-semibold uppercase tracking-wider text-stone-500">
                  Syllabus
                </dt>
                <dd className="mt-0.5 text-base font-bold text-stone-900">
                  {resolved.chaptersDone}/{resolved.totalChapters}
                </dd>
              </div>
              <div className="px-4 py-3">
                <dt className="font-mono text-[9px] font-semibold uppercase tracking-wider text-stone-500">
                  Tests
                </dt>
                <dd className="mt-0.5 text-base font-bold text-stone-900">
                  {resolved.examsDone}/{resolved.totalExams}
                </dd>
              </div>
              <div className="px-4 py-3">
                <dt className="font-mono text-[9px] font-semibold uppercase tracking-wider text-stone-500">
                  Highest Score
                </dt>
                <dd className="mt-0.5 text-base font-bold text-stone-900">
                  {resolved.examsDone ? `${resolved.bestExamScore}%` : "—"}
                </dd>
              </div>
            </dl>

            {resolved.achievements?.length > 0 && (
              <div className="mt-7">
                <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500">
                  Earned Badges ({resolved.achievements.length})
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {resolved.achievements.map((ach) => (
                    <HexBadgeCard
                      key={ach.id}
                      ach={ach}
                      unlocked
                      compact
                      idPrefix="verify-hex"
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Professional Actions */}
            <div className="mt-7 flex flex-wrap gap-2.5 border-t border-[#e2ddd2] pt-5">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                {copiedUrl ? "Verification URL copied ✓" : "Copy verification URL"}
              </button>
              <a
                href={buildLinkedInAddCertUrl({
                  state: {
                    currentLevel: resolved.level,
                    credentialId: resolved.credentialId,
                  },
                  verifyUrl,
                  issuedDate: resolved.issuedDate,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0a66c2] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#004182]"
              >
                <span>Add to LinkedIn Profile ↗</span>
              </a>
              <Link
                href="/"
                className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-700 transition hover:border-stone-900 hover:text-stone-900"
              >
                Curriculum Home
              </Link>
            </div>

            <p className="mt-5 text-[10px] text-stone-500">
              Issued by Lochan Jangid · First-Principles ML &amp; Deep Learning
              (self-tracked curriculum record; not an accredited university
              degree or third-party certification).
            </p>
          </div>
        </div>
      )}

      {/* Not Found State when an ID was provided without matching record */}
      {normalizedId && !resolved && !tokenMismatch && cloudChecked && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Not Found
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-slate-900">
            No public record found for {normalizedId}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Paste the learner&apos;s full verification link (containing{" "}
            <code>?view=…</code>) into the box above to verify the complete
            certificate snapshot.
          </p>
        </div>
      )}

      {/* Empty prompt when visiting /verify index */}
      {!normalizedId && !resolved && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="font-serif text-2xl font-bold text-slate-900">
            Verify a Certificate Record
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
            Enter a Certificate ID (format{" "}
            <code className="font-mono text-xs">LJ-MLDL-YYYY-XXXX</code>) or
            paste a full verification URL shared by a learner to inspect their
            rank, mastery score, and earned badges.
          </p>
        </div>
      )}
    </section>
  );
}
