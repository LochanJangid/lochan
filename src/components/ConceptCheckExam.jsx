"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useProgress } from "./ProgressProvider";

const DRAFT_KEY = "lochan_active_test_draft_v1";
const SECONDS_PER_QUESTION = 90;
const PASS_MARK = 75;
const TAB_SWITCH_PENALTY = 5; // -5% per tab/window switch
const FS_EXIT_PENALTY = 10; // -10% per fullscreen exit
const MAX_PENALTY = 50; // cap total rule-violation deduction at 50%

function computePenalty(tabSwitches, fsExits) {
  return Math.min(
    MAX_PENALTY,
    Math.max(0, tabSwitches) * TAB_SWITCH_PENALTY +
      Math.max(0, fsExits) * FS_EXIT_PENALTY
  );
}

function formatClock(sec) {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function getFullscreenElement() {
  if (typeof document === "undefined") return null;
  return (
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement ||
    null
  );
}

async function requestBrowserFullscreen() {
  if (typeof document === "undefined") return false;
  const el = document.documentElement;
  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen({ navigationUI: "hide" });
      return true;
    }
    if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
      return true;
    }
    if (el.msRequestFullscreen) {
      await el.msRequestFullscreen();
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

async function exitBrowserFullscreen() {
  if (typeof document === "undefined") return;
  if (!getFullscreenElement()) return;
  try {
    if (document.exitFullscreen) {
      await document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
      await document.webkitExitFullscreen();
    } else if (document.msExitFullscreen) {
      await document.msExitFullscreen();
    }
  } catch {
    // Ignore exit errors
  }
}

function readDraft() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !parsed.startedAt || !parsed.endAt) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeDraft(draft) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage errors
  }
}

function clearDraft() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export default function ConceptCheckExam({ exams, initialSlug = "all" }) {
  const searchParams = useSearchParams();
  const validSlugs = useMemo(
    () => ["all", ...exams.map((e) => e.slug)],
    [exams]
  );

  const [selectedSlug, setSelectedSlug] = useState(
    validSlugs.includes(initialSlug) ? initialSlug : "all"
  );

  // Sync selected exam from ?exam=<slug> deep links (e.g. from Playlists / Videos)
  useEffect(() => {
    const param = searchParams?.get("exam");
    if (param && validSlugs.includes(param)) {
      setSelectedSlug(param);
    }
  }, [searchParams, validSlugs]);
  const [phase, setPhase] = useState("dashboard"); // "dashboard" | "briefing" | "active" | "results"
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState([]);
  const [retryIds, setRetryIds] = useState(null);
  const [startedAt, setStartedAt] = useState(null);
  const [endAt, setEndAt] = useState(null);
  const [remainingSec, setRemainingSec] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [fsExits, setFsExits] = useState(0);
  const [integrityWarning, setIntegrityWarning] = useState("");
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [autoSubmitted, setAutoSubmitted] = useState(false);
  const [savedDraftInfo, setSavedDraftInfo] = useState(null);

  const submittedRef = useRef(false);
  const enteredFsRef = useRef(false);
  const lastFocusWarnRef = useRef(0);

  const { progress, recordExamAttempt } = useProgress();
  const bestScores = progress.bestScores;
  const attempts = progress.attempts;

  // Read ?exam=... deep link and check for recoverable active test draft
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramSlug = params.get("exam");
    if (paramSlug && validSlugs.includes(paramSlug)) {
      setSelectedSlug(paramSlug);
    }
    const existing = readDraft();
    if (existing && validSlugs.includes(existing.selectedSlug)) {
      setSavedDraftInfo(existing);
    }
  }, [validSlugs]);

  const baseQuestions = useMemo(() => {
    if (selectedSlug === "all") {
      return exams.flatMap((e) =>
        e.questions.map((q) => ({
          ...q,
          examLabel: e.shortLabel,
          examTitle: e.title,
        }))
      );
    }
    const found = exams.find((e) => e.slug === selectedSlug);
    if (!found) return [];
    return found.questions.map((q) => ({
      ...q,
      examLabel: found.shortLabel,
      examTitle: found.title,
    }));
  }, [exams, selectedSlug]);

  const questions = useMemo(() => {
    if (!retryIds) return baseQuestions;
    const set = new Set(retryIds);
    return baseQuestions.filter((q) => set.has(q.id));
  }, [baseQuestions, retryIds]);

  const currentQ = questions[currentIdx];
  const answeredCount = useMemo(
    () => questions.filter((q) => answers[q.id] !== undefined).length,
    [questions, answers]
  );
  const correctCount = useMemo(
    () => questions.filter((q) => answers[q.id] === q.correctIndex).length,
    [questions, answers]
  );
  const rawScorePct = questions.length
    ? Math.round((correctCount / questions.length) * 100)
    : 0;
  const penaltyPct = computePenalty(tabSwitches, fsExits);
  const scorePct = Math.max(0, rawScorePct - penaltyPct);
  const missedQuestions = useMemo(
    () => questions.filter((q) => answers[q.id] !== q.correctIndex),
    [questions, answers]
  );
  const totalTimeLimitSec = questions.length * SECONDS_PER_QUESTION;

  // Submit test cleanly (supports manual + automatic timeout submission)
  const finalizeTest = useCallback(
    (isAuto = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setShowSubmitConfirm(false);
      setShowExitConfirm(false);
      setAutoSubmitted(Boolean(isAuto));
      const now = Date.now();
      const computedElapsed = startedAt
        ? Math.max(0, Math.round((now - startedAt) / 1000))
        : elapsedSec;
      setElapsedSec(computedElapsed);
      setPhase("results");
      clearDraft();
      setSavedDraftInfo(null);
      exitBrowserFullscreen();

      const activeExam = exams.find((e) => e.slug === selectedSlug);
      const qCount = questions.length;
      const right = questions.filter(
        (q) => answers[q.id] === q.correctIndex
      ).length;
      const rawPct = qCount ? Math.round((right / qCount) * 100) : 0;
      const appliedPenalty = computePenalty(tabSwitches, fsExits);
      const finalPct = Math.max(0, rawPct - appliedPenalty);
      const missed = questions
        .filter((q) => answers[q.id] !== q.correctIndex)
        .map((q) => q.id);

      recordExamAttempt({
        examSlug: selectedSlug,
        examTitle:
          selectedSlug === "all"
            ? "Comprehensive Assessment"
            : activeExam?.title || selectedSlug,
        scorePct: finalPct,
        rawScorePct: rawPct,
        penaltyPct: appliedPenalty,
        tabSwitches,
        fsExits,
        correct: right,
        total: qCount,
        elapsedSec: computedElapsed,
        missedIds: missed,
        isRetake: Boolean(retryIds),
      });
    },
    [
      answers,
      elapsedSec,
      exams,
      fsExits,
      questions,
      recordExamAttempt,
      retryIds,
      selectedSlug,
      startedAt,
      tabSwitches,
    ]
  );

  // Debounced draft persistence to sessionStorage so clicks stay instantaneous
  useEffect(() => {
    if (phase !== "active" || !startedAt || !endAt) return undefined;
    const id = setTimeout(() => {
      writeDraft({
        selectedSlug,
        retryIds,
        answers,
        flagged,
        currentIdx,
        startedAt,
        endAt,
        tabSwitches,
        fsExits,
      });
    }, 180);
    return () => clearTimeout(id);
  }, [
    phase,
    selectedSlug,
    retryIds,
    answers,
    flagged,
    currentIdx,
    startedAt,
    endAt,
    tabSwitches,
    fsExits,
  ]);

  // Countdown timer with automatic submission at 00:00
  useEffect(() => {
    if (phase !== "active" || !endAt || !startedAt) return undefined;
    const tick = () => {
      const now = Date.now();
      const left = Math.max(0, Math.ceil((endAt - now) / 1000));
      setRemainingSec(left);
      setElapsedSec(Math.max(0, Math.round((now - startedAt) / 1000)));
      if (left <= 0) {
        finalizeTest(true);
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [phase, endAt, startedAt, finalizeTest]);

  // Track Fullscreen API state + log exits mid-test
  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(getFullscreenElement());
      setIsFullscreen(active);
      if (phase === "active") {
        if (active) {
          enteredFsRef.current = true;
        } else if (enteredFsRef.current) {
          setFsExits((n) => n + 1);
          setIntegrityWarning(
            `Fullscreen exited (-${FS_EXIT_PENALTY}% penalty). Resume fullscreen to avoid further deductions.`
          );
        }
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
    };
  }, [phase]);

  // Track tab/window focus switches during active test
  useEffect(() => {
    if (phase !== "active") return undefined;
    const logFocusLoss = () => {
      const now = Date.now();
      if (now - lastFocusWarnRef.current < 1200) return;
      lastFocusWarnRef.current = now;
      setTabSwitches((n) => n + 1);
      setIntegrityWarning(
        `Tab or window switch recorded (-${TAB_SWITCH_PENALTY}% penalty).`
      );
    };
    const onVisibility = () => {
      if (document.hidden) logFocusLoss();
    };
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", logFocusLoss);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", logFocusLoss);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [phase]);

  // Lock body scroll while inside fullscreen active test shell
  useEffect(() => {
    if (phase !== "active") return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [phase]);

  // Keyboard shortcuts during active test (1-4 / A-D, Arrows, F to flag)
  useEffect(() => {
    if (phase !== "active" || showSubmitConfirm || showExitConfirm || !currentQ) {
      return undefined;
    }
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (["1", "2", "3", "4"].includes(key)) {
        const idx = Number(key) - 1;
        if (idx < currentQ.options.length) {
          setAnswers((prev) => ({ ...prev, [currentQ.id]: idx }));
        }
      } else if (["a", "b", "c", "d"].includes(key)) {
        const idx = key.charCodeAt(0) - 97;
        if (idx < currentQ.options.length) {
          setAnswers((prev) => ({ ...prev, [currentQ.id]: idx }));
        }
      } else if (key === "arrowright" || key === "n") {
        setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
      } else if (key === "arrowleft" || key === "p") {
        setCurrentIdx((i) => Math.max(0, i - 1));
      } else if (key === "f") {
        setFlagged((prev) =>
          prev.includes(currentQ.id)
            ? prev.filter((id) => id !== currentQ.id)
            : [...prev, currentQ.id]
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, showSubmitConfirm, showExitConfirm, currentQ, questions.length]);

  function openBriefing(slug, subsetIds = null) {
    setSelectedSlug(slug);
    setRetryIds(subsetIds);
    setPhase("briefing");
  }

  async function beginTest() {
    submittedRef.current = false;
    enteredFsRef.current = false;
    setAutoSubmitted(false);
    setAnswers({});
    setFlagged([]);
    setCurrentIdx(0);
    setTabSwitches(0);
    setFsExits(0);
    setIntegrityWarning("");
    setShowSubmitConfirm(false);
    setShowExitConfirm(false);

    const now = Date.now();
    const limitSec = questions.length * SECONDS_PER_QUESTION;
    setStartedAt(now);
    setEndAt(now + limitSec * 1000);
    setRemainingSec(limitSec);
    setElapsedSec(0);
    setPhase("active");
    setSavedDraftInfo(null);

    const ok = await requestBrowserFullscreen();
    if (ok) {
      enteredFsRef.current = true;
      setIsFullscreen(true);
    }
  }

  async function resumeSavedDraft() {
    if (!savedDraftInfo) return;
    submittedRef.current = false;
    setSelectedSlug(savedDraftInfo.selectedSlug);
    setRetryIds(savedDraftInfo.retryIds || null);
    setAnswers(savedDraftInfo.answers || {});
    setFlagged(savedDraftInfo.flagged || []);
    setCurrentIdx(savedDraftInfo.currentIdx || 0);
    setStartedAt(savedDraftInfo.startedAt);
    setEndAt(savedDraftInfo.endAt);
    setTabSwitches(savedDraftInfo.tabSwitches || 0);
    setFsExits(savedDraftInfo.fsExits || 0);
    setIntegrityWarning("");
    setAutoSubmitted(false);
    setPhase("active");
    setSavedDraftInfo(null);
    const ok = await requestBrowserFullscreen();
    if (ok) {
      enteredFsRef.current = true;
      setIsFullscreen(true);
    }
  }

  function discardDraft() {
    clearDraft();
    setSavedDraftInfo(null);
  }

  function pickAnswer(qId, optIndex) {
    setAnswers((prev) => ({ ...prev, [qId]: optIndex }));
  }

  function clearAnswer(qId) {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[qId];
      return next;
    });
  }

  function toggleFlag(qId) {
    setFlagged((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    );
  }

  async function toggleFullscreen() {
    if (getFullscreenElement()) {
      await exitBrowserFullscreen();
    } else {
      const ok = await requestBrowserFullscreen();
      if (ok) {
        enteredFsRef.current = true;
        setIntegrityWarning("");
      }
    }
  }

  function abandonTest() {
    setShowExitConfirm(false);
    clearDraft();
    setSavedDraftInfo(null);
    exitBrowserFullscreen();
    setPhase("dashboard");
    setRetryIds(null);
    setAnswers({});
    setFlagged([]);
    setStartedAt(null);
    setEndAt(null);
    setElapsedSec(0);
    setRemainingSec(0);
  }

  function returnToDashboard() {
    exitBrowserFullscreen();
    setPhase("dashboard");
    setRetryIds(null);
    setAnswers({});
    setFlagged([]);
    setStartedAt(null);
    setEndAt(null);
    setElapsedSec(0);
    setRemainingSec(0);
  }

  const allTotalQuestions = exams.reduce((s, e) => s + e.questions.length, 0);

  // Per-section breakdown for results report
  const sectionStats = useMemo(() => {
    const map = new Map();
    for (const q of questions) {
      const key = q.examLabel || "Assessment";
      const cur = map.get(key) || {
        label: key,
        title: q.examTitle || key,
        right: 0,
        total: 0,
      };
      cur.total += 1;
      if (answers[q.id] === q.correctIndex) cur.right += 1;
      map.set(key, cur);
    }
    return Array.from(map.values());
  }, [questions, answers]);

  // ── DASHBOARD ────────────────────────────────────────────────────────────────
  if (phase === "dashboard") {
    const cards = [
      {
        slug: "all",
        label: "Comprehensive Test",
        title: "All Assessments Combined",
        count: allTotalQuestions,
      },
      ...exams.map((e) => ({
        slug: e.slug,
        label: `${e.shortLabel} · ${e.playlistTitle}`,
        title: e.title,
        count: e.questions.length,
      })),
    ];

    return (
      <div className="space-y-8">
        {savedDraftInfo && (
          <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 p-5 sm:flex-row sm:items-center">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800">
                Unfinished Test Detected
              </p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                You have an in-progress session saved in this tab (
                {Object.keys(savedDraftInfo.answers || {}).length} answered).
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={resumeSavedDraft}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                Resume test
              </button>
              <button
                type="button"
                onClick={discardDraft}
                className="rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        {/* Strict Test Rules Strip */}
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-4 sm:p-5">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Format
            </p>
            <p className="mt-0.5 font-bold text-slate-900">
              Timed · Fullscreen
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Time Limit
            </p>
            <p className="mt-0.5 font-bold text-slate-900">
              {SECONDS_PER_QUESTION}s per question
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Pass Threshold
            </p>
            <p className="mt-0.5 font-bold text-slate-900">{PASS_MARK}%</p>
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Violations
            </p>
            <p className="mt-0.5 font-bold text-slate-900">
              -{TAB_SWITCH_PENALTY}% tab · -{FS_EXIT_PENALTY}% FS
            </p>
          </div>
        </div>

        {/* Assessment cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {cards.map((card) => {
            const isSelected = selectedSlug === card.slug;
            const best = bestScores[card.slug];
            const limitMin = Math.round((card.count * SECONDS_PER_QUESTION) / 60);
            return (
              <article
                key={card.slug}
                onClick={() => setSelectedSlug(card.slug)}
                className={`course-card flex cursor-pointer flex-col justify-between rounded-2xl p-6 ${
                  isSelected ? "border-slate-900 ring-2 ring-slate-200" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-rose-600">
                      {card.label}
                    </span>
                    <div className="flex items-center gap-2">
                      {best !== undefined && (
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                            best >= PASS_MARK
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          Best: {best}%
                        </span>
                      )}
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                        {card.count} Q
                      </span>
                    </div>
                  </div>

                  <h2 className="mt-3 text-xl font-bold text-slate-900">
                    {card.title}
                  </h2>
                  <p className="mt-2 font-mono text-xs text-slate-500">
                    {card.count} questions · {limitMin} min limit · Auto-submit
                    on timeout
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs font-medium text-slate-500">
                    Fullscreen enforced
                  </span>
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      openBriefing(card.slug, null);
                    }}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    Start test →
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Saved Attempt History */}
        {attempts.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
              <h3 className="text-sm font-bold text-slate-900">
                Recorded test attempts ({attempts.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-white text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Assessment</th>
                    <th className="px-4 py-3 font-semibold">Score</th>
                    <th className="px-4 py-3 font-semibold">Time</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-6 py-3 text-right font-semibold">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attempts.slice(0, 10).map((att) => (
                    <tr key={att.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3 font-semibold text-slate-900">
                        {att.examTitle}
                        {att.isRetake && (
                          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600">
                            retake
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">
                        {att.scorePct}%{" "}
                        <span className="font-normal text-slate-500">
                          ({att.correct}/{att.total})
                        </span>
                        {att.penaltyPct > 0 && (
                          <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            -{att.penaltyPct}%
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600">
                        {formatClock(att.elapsedSec || 0)}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {att.createdAt
                          ? new Date(att.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <span
                          className={`rounded-md px-2 py-0.5 font-semibold ${
                            att.scorePct >= PASS_MARK
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {att.scorePct >= PASS_MARK ? "Passed" : "Not Passed"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── PRE-TEST BRIEFING ────────────────────────────────────────────────────────
  if (phase === "briefing") {
    const activeExam = exams.find((e) => e.slug === selectedSlug);
    const title =
      selectedSlug === "all"
        ? "All Assessments Combined"
        : activeExam?.title || "Assessment";

    return (
      <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 bg-slate-900 px-8 py-6 text-white">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Assessment Briefing
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight">
            {retryIds ? `${title} — Retake Missed` : title}
          </h2>
        </div>

        <div className="p-8">
          <dl className="grid grid-cols-3 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
            <div>
              <dt className="font-mono text-[10px] uppercase text-slate-500">
                Questions
              </dt>
              <dd className="mt-0.5 text-xl font-bold text-slate-900">
                {questions.length}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase text-slate-500">
                Duration
              </dt>
              <dd className="mt-0.5 font-mono text-xl font-bold text-slate-900">
                {formatClock(totalTimeLimitSec)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase text-slate-500">
                Pass Mark
              </dt>
              <dd className="mt-0.5 text-xl font-bold text-slate-900">
                {PASS_MARK}%
              </dd>
            </div>
          </dl>

          <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-900" />
              <span>
                The test launches in <strong>full-screen mode</strong> covering
                all navigation and distractions.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-900" />
              <span>
                <strong>No hints, explanations, or feedback</strong> are shown
                during the assessment.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-900" />
              <span>
                Rule violations deduct from your final score:{" "}
                <strong>-{TAB_SWITCH_PENALTY}% per tab/window switch</strong>{" "}
                and <strong>-{FS_EXIT_PENALTY}% per fullscreen exit</strong>{" "}
                (capped at -{MAX_PENALTY}%).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-900" />
              <span>
                The test submits automatically when the countdown reaches{" "}
                <code className="font-mono text-xs">00:00</code>. Progress is
                auto-saved if you accidentally reload.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-900" />
              <span>
                Keyboard: <kbd className="rounded border bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">1–4</kbd> or{" "}
                <kbd className="rounded border bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">A–D</kbd> answer,{" "}
                <kbd className="rounded border bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">←/→</kbd> navigate,{" "}
                <kbd className="rounded border bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">F</kbd> flag.
              </span>
            </li>
          </ul>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={returnToDashboard}
              className="text-xs font-semibold text-slate-600 transition hover:text-slate-900"
            >
              ← Back to assessments
            </button>
            <button
              type="button"
              onClick={beginTest}
              className="btn-primary inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold"
            >
              <span>Begin Test (Fullscreen)</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── RESULTS REPORT (STRICTLY NO TEACHING / NO EXPLANATIONS) ─────────────────
  if (phase === "results") {
    const passed = scorePct >= PASS_MARK;
    const skippedCount = questions.filter(
      (q) => answers[q.id] === undefined
    ).length;
    const incorrectCount = questions.length - correctCount - skippedCount;
    const cleanIntegrity = tabSwitches === 0 && fsExits === 0;

    return (
      <div className="space-y-8">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="grid grid-cols-1 gap-6 bg-slate-900 p-8 text-white md:grid-cols-12 md:items-center">
            <div className="md:col-span-8">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                {autoSubmitted
                  ? "Time Expired · Auto-Submitted"
                  : retryIds
                    ? "Retake Score Report"
                    : "Official Test Score Report"}
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                {passed ? "Passed" : "Not Passed"}
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                {correctCount} correct · {incorrectCount} incorrect ·{" "}
                {skippedCount} unanswered · Time:{" "}
                <span className="font-mono font-semibold text-white">
                  {formatClock(elapsedSec)}
                </span>
              </p>

              {penaltyPct > 0 && (
                <p className="mt-1.5 font-mono text-xs text-amber-300">
                  Raw score: {rawScorePct}% · Violation penalty: -{penaltyPct}%{" "}
                  → Final score: {scorePct}%
                </p>
              )}

              <div className="mt-4 inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/10 px-3 py-1 font-mono text-[11px]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    cleanIntegrity ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span>
                  {cleanIntegrity
                    ? "Session integrity: Clean (no deduction)"
                    : `Session integrity: ${tabSwitches} tab switch${
                        tabSwitches === 1 ? "" : "es"
                      } · ${fsExits} fullscreen exit${
                        fsExits === 1 ? "" : "s"
                      } (-${penaltyPct}% applied)`}
                </span>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                {missedQuestions.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      openBriefing(
                        selectedSlug,
                        missedQuestions.map((q) => q.id)
                      )
                    }
                    className="btn-primary rounded-lg px-5 py-2.5 text-xs font-semibold sm:text-sm"
                  >
                    Retake {missedQuestions.length} incorrect →
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openBriefing(selectedSlug, null)}
                  className="rounded-lg border border-slate-600 bg-slate-800 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-700 sm:text-sm"
                >
                  Retake full test
                </button>
                <button
                  type="button"
                  onClick={returnToDashboard}
                  className="rounded-lg px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:text-white sm:text-sm"
                >
                  ← All assessments
                </button>
              </div>
            </div>

            <div className="flex flex-col items-start md:col-span-4 md:items-end">
              <div
                className={`flex h-32 w-32 flex-col items-center justify-center rounded-2xl border-2 ${
                  passed
                    ? "border-emerald-400 bg-emerald-500/15"
                    : "border-rose-400 bg-rose-500/15"
                }`}
              >
                <span className="font-mono text-4xl font-bold text-white">
                  {scorePct}%
                </span>
                <span
                  className={`mt-1 text-[11px] font-bold uppercase tracking-wider ${
                    passed ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  {passed ? "PASSED" : "FAIL"}
                </span>
              </div>
            </div>
          </div>

          {/* Per-section score breakdown */}
          <div className="grid grid-cols-1 gap-4 border-t border-slate-200 bg-slate-50 p-6 sm:grid-cols-3">
            {sectionStats.map((st) => (
              <div
                key={st.label}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {st.label}
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {st.right} / {st.total}
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      st.right / st.total >= PASS_MARK / 100
                        ? "bg-emerald-600"
                        : "bg-rose-600"
                    }`}
                    style={{
                      width: `${Math.round((st.right / st.total) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Strict Answer Key (No teaching explanations) */}
        <div className="space-y-3">
          <h3 className="text-lg font-bold text-slate-900">Answer Key</h3>
          {questions.map((q, idx) => {
            const userPick = answers[q.id];
            const isCorrect = userPick === q.correctIndex;
            return (
              <article
                key={q.id}
                className={`rounded-xl border bg-white p-5 ${
                  isCorrect ? "border-emerald-200" : "border-rose-200"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-slate-500">
                    Q{idx + 1} · {q.examLabel}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-semibold ${
                      isCorrect
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {isCorrect
                      ? "Correct"
                      : userPick === undefined
                        ? "Unanswered"
                        : "Incorrect"}
                  </span>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {q.prompt}
                </p>
                <div className="mt-3 grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
                  <p className="rounded-lg bg-slate-50 px-3 py-2 text-slate-700">
                    <strong>Your response:</strong>{" "}
                    {userPick !== undefined ? q.options[userPick] : "—"}
                  </p>
                  <p className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-900">
                    <strong>Correct key:</strong> {q.options[q.correctIndex]}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  // ── FULLSCREEN ACTIVE TEST SHELL ─────────────────────────────────────────────
  if (!currentQ) return null;
  const userChoice = answers[currentQ.id];
  const isFlagged = flagged.includes(currentQ.id);
  const timerUrgent = remainingSec <= 30;
  const timerWarning = remainingSec <= 120 && remainingSec > 30;
  const unansweredCount = questions.length - answeredCount;
  const activeExam = exams.find((e) => e.slug === selectedSlug);

  return (
    <div
      role="application"
      aria-label="Fullscreen Assessment"
      className="fixed inset-0 z-[100] flex flex-col overflow-hidden bg-slate-100"
    >
      {/* Top Exam Control Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 shadow-sm sm:px-6">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
            Assessment in Progress
          </p>
          <p className="truncate text-sm font-bold text-slate-900">
            {selectedSlug === "all"
              ? "All Assessments Combined"
              : activeExam?.title || selectedSlug}
          </p>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <span
            aria-live="polite"
            className={`rounded-lg border px-3 py-1.5 font-mono text-sm font-bold tabular-nums ${
              timerUrgent
                ? "animate-pulse border-rose-500 bg-rose-50 text-rose-700"
                : timerWarning
                  ? "border-amber-400 bg-amber-50 text-amber-800"
                  : "border-slate-200 bg-slate-50 text-slate-900"
            }`}
          >
            {formatClock(remainingSec)}
          </span>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-900"
          >
            {isFullscreen ? "Exit FS" : "Fullscreen"}
          </button>

          <button
            type="button"
            onClick={() => setShowSubmitConfirm(true)}
            className="btn-primary rounded-lg px-4 py-1.5 text-xs font-semibold"
          >
            Submit Test
          </button>

          <button
            type="button"
            onClick={() => setShowExitConfirm(true)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rose-300 hover:text-rose-700"
          >
            Exit
          </button>
        </div>
      </header>

      {/* Integrity warning strip */}
      {integrityWarning && (
        <div
          role="alert"
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 sm:px-6"
        >
          <span>
            {integrityWarning}{" "}
            <span className="font-mono font-normal">
              (Tab switches: {tabSwitches} · FS exits: {fsExits} · Score
              penalty: -{penaltyPct}%)
            </span>
          </span>
          <div className="flex items-center gap-2">
            {!isFullscreen && (
              <button
                type="button"
                onClick={toggleFullscreen}
                className="rounded bg-amber-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-800"
              >
                Resume Fullscreen
              </button>
            )}
            <button
              type="button"
              onClick={() => setIntegrityWarning("")}
              className="text-amber-800 hover:text-amber-950"
              aria-label="Dismiss warning"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Main Test Workspace */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-10">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Question Card */}
          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-6 py-3.5 text-xs">
                <span className="font-mono font-bold text-slate-900">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <div className="flex items-center gap-2">
                  {userChoice !== undefined && (
                    <button
                      type="button"
                      onClick={() => clearAnswer(currentQ.id)}
                      className="rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleFlag(currentQ.id)}
                    className={`rounded-md border px-2.5 py-1 font-semibold transition ${
                      isFlagged
                        ? "border-amber-400 bg-amber-50 text-amber-800"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-400"
                    }`}
                  >
                    {isFlagged ? "⚑ Flagged" : "⚐ Flag"}
                  </button>
                </div>
              </div>

              <div className="p-6 sm:p-8">
                <h2 className="text-lg font-bold leading-snug text-slate-900 sm:text-xl">
                  {currentQ.prompt}
                </h2>

                {currentQ.code && (
                  <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
                    <code>{currentQ.code}</code>
                  </pre>
                )}

                <div className="mt-6 space-y-2.5">
                  {currentQ.options.map((opt, optIdx) => {
                    const isPicked = userChoice === optIdx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => pickAnswer(currentQ.id, optIdx)}
                        className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition ${
                          isPicked
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50"
                        }`}
                      >
                        <span className="mt-0.5 font-mono text-xs font-bold opacity-75">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Prev / Next */}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => i - 1)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 transition hover:border-slate-900 disabled:opacity-40"
                  >
                    ← Previous
                  </button>

                  {currentIdx < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((i) => i + 1)}
                      className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                    >
                      Next →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowSubmitConfirm(true)}
                      className="btn-primary rounded-lg px-6 py-2 text-xs font-semibold"
                    >
                      Review &amp; Submit
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Question Navigator Sidebar */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900">Question Palette</span>
                <span className="font-mono text-slate-600">
                  {answeredCount}/{questions.length} answered
                </span>
              </div>

              <div className="mt-4 grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const isCurrent = idx === currentIdx;
                  const isAns = answers[q.id] !== undefined;
                  const isFlg = flagged.includes(q.id);
                  let cls = "border-slate-200 bg-white text-slate-700";
                  if (isCurrent) {
                    cls = "border-rose-600 bg-rose-600 text-white";
                  } else if (isFlg) {
                    cls = "border-amber-400 bg-amber-50 text-amber-900";
                  } else if (isAns) {
                    cls = "border-slate-900 bg-slate-900 text-white";
                  }
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-9 rounded-lg border font-mono text-xs font-bold transition ${cls}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-slate-900" />
                  Answered
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-amber-400 bg-amber-50" />
                  Flagged ({flagged.length})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-slate-300 bg-white" />
                  Unanswered ({unansweredCount})
                </span>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
                <p>
                  Tab switches:{" "}
                  <strong className="text-slate-800">{tabSwitches}</strong> · FS
                  exits: <strong className="text-slate-800">{fsExits}</strong>
                </p>
                {penaltyPct > 0 && (
                  <p className="mt-1 font-mono font-semibold text-amber-800">
                    Active penalty: -{penaltyPct}% (max -{MAX_PENALTY}%)
                  </p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">
              Submit this test?
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Once submitted, your answers are locked and scored immediately.
            </p>
            <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
              <div>
                <dt className="text-slate-500">Answered</dt>
                <dd className="mt-0.5 text-base font-bold text-slate-900">
                  {answeredCount}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Unanswered</dt>
                <dd className="mt-0.5 text-base font-bold text-rose-600">
                  {unansweredCount}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Flagged</dt>
                <dd className="mt-0.5 text-base font-bold text-amber-700">
                  {flagged.length}
                </dd>
              </div>
            </dl>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-slate-900"
              >
                Continue test
              </button>
              <button
                type="button"
                onClick={() => finalizeTest(false)}
                className="btn-primary rounded-lg px-5 py-2 text-xs font-semibold"
              >
                Confirm &amp; Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">
              Exit without submitting?
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Your current answers and timer will be discarded and will not be
              recorded.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-slate-900"
              >
                Stay in test
              </button>
              <button
                type="button"
                onClick={abandonTest}
                className="rounded-lg bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Discard &amp; Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
