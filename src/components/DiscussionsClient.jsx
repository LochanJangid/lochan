"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useProgress } from "./ProgressProvider";
import { computeLevelState, getLevelNameColor } from "../lib/levels";
import {
  getCurrentIdToken,
  isFirebaseConfigured,
  subscribeDiscussions,
} from "../lib/firebaseClient";
import rawVideos from "../data/videos.json";

const LEGACY_LOCAL_DISCUSSIONS_KEY = "lochan_discussions_v1";
const LEGACY_MIGRATED_KEY = "lochan_discussions_migrated_v1";
const ANON_ID_KEY = "lochan_anon_voter_id";
const DRAFT_COMPOSER_KEY = "lochan_discussion_draft_v1";
const DRAFT_REPLIES_KEY = "lochan_discussion_reply_drafts_v1";
const POLL_INTERVAL_MS = 15000;

const CATEGORIES = [
  { id: "all", label: "All" },
  {
    id: "question",
    label: "Question",
    pill: "bg-rose-50 text-rose-700 border-rose-200",
  },
  {
    id: "code",
    label: "Code & Debug",
    pill: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    id: "lecture",
    label: "Lecture Note",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    id: "showcase",
    label: "Show & Tell",
    pill: "bg-amber-50 text-amber-800 border-amber-200",
  },
];

const CODE_LANGS = ["python", "javascript", "bash", "sql", "json", "text"];

const LECTURE_OPTIONS = [
  { id: "general", title: "General", short: "General", youtubeId: "" },
  ...rawVideos.map((v) => ({
    id: v.youtubeId,
    title: v.title,
    short:
      v.youtubeId === "D8Exwj1_yEQ"
        ? "Linear Regression & GD"
        : v.youtubeId === "wRuelk58hdU"
          ? "Classification NN & Backprop"
          : v.youtubeId === "aenpTk8blIs"
            ? "RAG: Zero to Hero"
            : v.title.slice(0, 28),
    youtubeId: v.youtubeId,
  })),
];

function getCategoryMeta(id) {
  return (
    CATEGORIES.find((c) => c.id === id) || {
      id: "question",
      label: "Question",
      pill: "bg-slate-100 text-slate-700 border-slate-200",
    }
  );
}

function getLectureMeta(id) {
  return LECTURE_OPTIONS.find((l) => l.id === id) || LECTURE_OPTIONS[0];
}

function parseTimestampSeconds(ts) {
  if (!ts || typeof ts !== "string") return 0;
  const parts = ts.trim().split(":").map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function formatRelativeTime(ms) {
  if (!ms) return "just now";
  const diff = Math.max(0, Date.now() - ms);
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day}d ago`;
  return new Date(ms).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function readJsonStorage(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  if (typeof window === "undefined") return;
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // ignore quota / private mode errors
  }
}

function getOrCreateAnonId() {
  if (typeof window === "undefined") return "guest";
  try {
    let id = window.localStorage.getItem(ANON_ID_KEY);
    if (!id) {
      id = `anon-${Math.random().toString(36).slice(2, 10)}${Date.now()
        .toString(36)
        .slice(-4)}`;
      window.localStorage.setItem(ANON_ID_KEY, id);
    }
    return id;
  } catch {
    return "guest";
  }
}

function computeStatsLocal(threads) {
  let totalReplies = 0;
  let solvedCount = 0;
  const categories = {
    all: threads.length,
    question: 0,
    code: 0,
    lecture: 0,
    showcase: 0,
  };
  for (const t of threads) {
    totalReplies += (t.replies || []).filter((r) => !r.deleted).length;
    if (t.solved) solvedCount += 1;
    if (categories[t.category] !== undefined) categories[t.category] += 1;
  }
  return { total: threads.length, totalReplies, solvedCount, categories };
}

function buildReplyTree(replies, acceptedReplyId) {
  const list = Array.isArray(replies) ? replies : [];
  const byId = new Map();
  for (const r of list) {
    if (r?.id) byId.set(r.id, r);
  }
  const roots = [];
  const childrenByParent = new Map();

  for (const r of list) {
    if (!r?.id) continue;
    const pId = r.parentReplyId && byId.has(r.parentReplyId) ? r.parentReplyId : null;
    if (!pId) {
      roots.push(r);
    } else {
      const arr = childrenByParent.get(pId) || [];
      arr.push(r);
      childrenByParent.set(pId, arr);
    }
  }

  roots.sort((a, b) => {
    if (a.id === acceptedReplyId) return -1;
    if (b.id === acceptedReplyId) return 1;
    return (a.createdAtMs || 0) - (b.createdAtMs || 0);
  });

  for (const [, arr] of childrenByParent) {
    arr.sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
  }

  return { roots, childrenByParent, byId };
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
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

async function apiRequest(url, { method = "GET", body, actorId } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (actorId) headers["x-actor-id"] = actorId;
  if (isFirebaseConfigured) {
    const idToken = await getCurrentIdToken();
    if (idToken) headers["Authorization"] = `Bearer ${idToken}`;
  }

  const res = await fetch(url, {
    method,
    headers,
    cache: "no-store",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data;
}

function CodeBlock({ code, lang = "python" }) {
  const [copied, setCopied] = useState(false);
  if (!code?.trim()) return null;

  async function handleCopy() {
    const ok = await copyText(code);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3.5 py-1.5">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {lang || "code"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
        >
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInline(line, keyPrefix) {
  const parts = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-rose-700"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong
          key={`${keyPrefix}-b-${idx++}`}
          className="font-semibold text-slate-900"
        >
          {token.slice(2, -2)}
        </strong>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

/**
 * Pure React safe renderer for **bold**, `inline code`, and ```fenced code``` blocks (no dangerouslySetInnerHTML).
 */
function FormattedText({ text }) {
  if (!text) return null;
  const blocks = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;
  let bIdx = 0;

  while ((match = fenceRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      const prose = text.slice(lastIndex, match.index);
      blocks.push({ type: "prose", content: prose, key: `p-${bIdx++}` });
    }
    blocks.push({
      type: "code",
      lang: match[1] || "python",
      content: match[2].replace(/\n$/, ""),
      key: `code-${bIdx++}`,
    });
    lastIndex = fenceRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    blocks.push({
      type: "prose",
      content: text.slice(lastIndex),
      key: `p-${bIdx++}`,
    });
  }

  return (
    <div className="space-y-2 text-sm leading-relaxed text-slate-700">
      {blocks.map((block) => {
        if (block.type === "code") {
          return (
            <CodeBlock
              key={block.key}
              code={block.content}
              lang={block.lang}
            />
          );
        }
        return block.content
          .split(/\n{2,}/)
          .map((para) => para.trim())
          .filter(Boolean)
          .map((para, pIdx) => (
            <p key={`${block.key}-${pIdx}`} className="whitespace-pre-line">
              {renderInline(para, `${block.key}-${pIdx}`)}
            </p>
          ));
      })}
    </div>
  );
}

function AvatarChip({ name, avatar }) {
  const initials = (name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
  if (avatar) {
    return (
      <img
        src={avatar}
        alt={name}
        referrerPolicy="no-referrer"
        className="h-7 w-7 shrink-0 rounded-full border border-slate-200 object-cover"
      />
    );
  }
  return (
    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-900 text-[10px] font-bold text-white">
      {initials || "U"}
    </span>
  );
}

export default function DiscussionsClient({ initialData = null }) {
  const { progress, user, loginWithGoogle } = useProgress();
  const levelState = useMemo(
    () => computeLevelState(progress, user),
    [progress, user]
  );

  const [threads, setThreads] = useState(initialData?.threads || []);
  const [serverStats, setServerStats] = useState(initialData?.stats || null);
  const [serverStatus, setServerStatus] = useState(
    initialData ? "connected" : "connecting"
  ); // connecting | connected | error
  const [serverError, setServerError] = useState("");

  const [selectedId, setSelectedId] = useState(null);
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeLecture, setActiveLecture] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("latest");
  const [composerOpen, setComposerOpen] = useState(false);

  // Composer form state
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [code, setCode] = useState("");
  const [codeLang, setCodeLang] = useState("python");
  const [category, setCategory] = useState("question");
  const [lectureId, setLectureId] = useState("general");
  const [chapterTimestamp, setChapterTimestamp] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [guestName, setGuestName] = useState("");
  const [composerTab, setComposerTab] = useState("write");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Thread edit state
  const [editingThread, setEditingThread] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editCodeLang, setEditCodeLang] = useState("python");
  const [editCategory, setEditCategory] = useState("question");
  const [editLectureId, setEditLectureId] = useState("general");
  const [editTimestamp, setEditTimestamp] = useState("");
  const [editTags, setEditTags] = useState("");
  const [editThreadError, setEditThreadError] = useState("");
  const [savingThreadEdit, setSavingThreadEdit] = useState(false);
  const [confirmDeleteThreadId, setConfirmDeleteThreadId] = useState(null);

  // Reply state
  const [replyBody, setReplyBody] = useState("");
  const [replyCode, setReplyCode] = useState("");
  const [replyLang, setReplyLang] = useState("python");
  const [replyShowCode, setReplyShowCode] = useState(false);
  const [replyError, setReplyError] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);

  // Reply edit / delete / nested reply-to-reply state
  const [editingReplyId, setEditingReplyId] = useState(null);
  const [replyingToId, setReplyingToId] = useState(null);
  const [childReplyBody, setChildReplyBody] = useState("");
  const [childReplyCode, setChildReplyCode] = useState("");
  const [childReplyLang, setChildReplyLang] = useState("python");
  const [childReplyShowCode, setChildReplyShowCode] = useState(false);
  const [childReplyError, setChildReplyError] = useState("");
  const [submittingChildReply, setSubmittingChildReply] = useState(false);
  const [editReplyBody, setEditReplyBody] = useState("");
  const [editReplyCode, setEditReplyCode] = useState("");
  const [editReplyLang, setEditReplyLang] = useState("python");
  const [editReplyError, setEditReplyError] = useState("");
  const [savingReplyEdit, setSavingReplyEdit] = useState(false);
  const [confirmDeleteReplyId, setConfirmDeleteReplyId] = useState(null);

  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("default"); // default | error
  const toastTimerRef = useRef(null);
  const migrationRanRef = useRef(false);
  const draftLoadedRef = useRef(false);
  const [anonId, setAnonId] = useState("guest");

  const showToast = useCallback((msg, tone = "default") => {
    setToast(msg);
    setToastTone(tone);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Hydrate stable browser actor ID & composer draft
  useEffect(() => {
    setAnonId(getOrCreateAnonId());

    const draft = readJsonStorage(DRAFT_COMPOSER_KEY, null);
    if (draft && typeof draft === "object") {
      if (typeof draft.title === "string") setTitle(draft.title);
      if (typeof draft.body === "string") setBody(draft.body);
      if (typeof draft.code === "string") setCode(draft.code);
      if (typeof draft.codeLang === "string") setCodeLang(draft.codeLang);
      if (typeof draft.category === "string") setCategory(draft.category);
      if (typeof draft.lectureId === "string") setLectureId(draft.lectureId);
      if (typeof draft.chapterTimestamp === "string") {
        setChapterTimestamp(draft.chapterTimestamp);
      }
      if (typeof draft.tagsInput === "string") setTagsInput(draft.tagsInput);
      if (typeof draft.guestName === "string") setGuestName(draft.guestName);
    }
    draftLoadedRef.current = true;
  }, []);

  // Persist composer draft so accidental refreshes never lose typed text
  useEffect(() => {
    if (!draftLoadedRef.current) return;
    if (!title && !body && !code && !tagsInput && !chapterTimestamp) {
      writeJsonStorage(DRAFT_COMPOSER_KEY, null);
      return;
    }
    writeJsonStorage(DRAFT_COMPOSER_KEY, {
      title,
      body,
      code,
      codeLang,
      category,
      lectureId,
      chapterTimestamp,
      tagsInput,
      guestName,
    });
  }, [
    title,
    body,
    code,
    codeLang,
    category,
    lectureId,
    chapterTimestamp,
    tagsInput,
    guestName,
  ]);

  // Restore / sync deep-linked ?thread=<id>
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const syncFromUrl = () => {
      const sp = new URLSearchParams(window.location.search);
      const threadParam = sp.get("thread");
      setSelectedId(threadParam || null);
    };
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const selectThread = useCallback((id) => {
    setSelectedId(id || null);
    setEditingThread(false);
    setEditingReplyId(null);
    setConfirmDeleteThreadId(null);
    setConfirmDeleteReplyId(null);
    setReplyingToId(null);
    setChildReplyError("");
    setReplyError("");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (id) {
        url.searchParams.set("thread", id);
      } else {
        url.searchParams.delete("thread");
      }
      window.history.pushState({}, "", url.pathname + url.search);
    }
  }, []);

  // Load saved reply draft when switching threads
  useEffect(() => {
    if (!selectedId) return;
    const drafts = readJsonStorage(DRAFT_REPLIES_KEY, {});
    const d = drafts?.[selectedId];
    setReplyBody(typeof d?.body === "string" ? d.body : "");
    setReplyCode(typeof d?.code === "string" ? d.code : "");
    setReplyLang(typeof d?.codeLang === "string" ? d.codeLang : "python");
    setReplyShowCode(Boolean(d?.code));
  }, [selectedId]);

  // Auto-save reply draft per thread
  useEffect(() => {
    if (!selectedId) return;
    const drafts = readJsonStorage(DRAFT_REPLIES_KEY, {});
    if (!replyBody && !replyCode) {
      if (drafts && selectedId in drafts) {
        delete drafts[selectedId];
        writeJsonStorage(DRAFT_REPLIES_KEY, drafts);
      }
      return;
    }
    drafts[selectedId] = {
      body: replyBody,
      code: replyCode,
      codeLang: replyLang,
    };
    writeJsonStorage(DRAFT_REPLIES_KEY, drafts);
  }, [selectedId, replyBody, replyCode, replyLang]);

  const voterId = user?.uid || anonId;
  const getActorId = useCallback(
    () => user?.uid || getOrCreateAnonId(),
    [user?.uid]
  );
  const currentAuthorName =
    progress?.profile?.displayName?.trim() ||
    user?.displayName?.trim() ||
    guestName.trim() ||
    user?.email?.split("@")[0] ||
    "Learner";
  const currentAuthorAvatar =
    progress?.profile?.photoDataUrl || user?.photoURL || "";
  const currentAuthorLevel = user ? levelState.currentLevel.name : "Guest";

  const applyThreadUpdate = useCallback((updatedThread, nextStats) => {
    setThreads((prev) => {
      const exists = prev.some((t) => t.id === updatedThread.id);
      const next = exists
        ? prev.map((t) => (t.id === updatedThread.id ? updatedThread : t))
        : [updatedThread, ...prev];
      if (!nextStats) {
        setServerStats(computeStatsLocal(next));
      }
      return next;
    });
    if (nextStats) setServerStats(nextStats);
  }, []);

  const [serverStorage, setServerStorage] = useState(
    initialData?.storage || "local"
  );

  const fetchDiscussions = useCallback(async () => {
    try {
      const data = await apiRequest("/api/discussions?sort=latest");
      setThreads(Array.isArray(data?.threads) ? data.threads : []);
      setServerStats(data?.stats || null);
      if (data?.storage) setServerStorage(data.storage);
      setServerStatus("connected");
      setServerError("");
      return data;
    } catch (err) {
      setServerStatus("error");
      setServerError(err?.message || "Could not load discussions.");
      return null;
    }
  }, []);

  // One-time migration of legacy localStorage discussions + initial fetch only when SSR had no data
  useEffect(() => {
    let active = true;
    (async () => {
      let didImport = false;
      const migratedFlag =
        typeof window !== "undefined"
          ? window.localStorage.getItem(LEGACY_MIGRATED_KEY)
          : "1";

      if (!migrationRanRef.current && !migratedFlag) {
        migrationRanRef.current = true;
        const legacyThreads = readJsonStorage(LEGACY_LOCAL_DISCUSSIONS_KEY, null);
        if (Array.isArray(legacyThreads) && legacyThreads.length > 0) {
          try {
            const res = await apiRequest("/api/discussions/import", {
              method: "POST",
              body: { threads: legacyThreads },
            });
            window.localStorage.setItem(LEGACY_MIGRATED_KEY, "1");
            if (active && res?.imported > 0) {
              didImport = true;
              showToast(
                `Synced ${res.imported} previous ${
                  res.imported === 1 ? "discussion" : "discussions"
                } ✓`
              );
            }
          } catch {
            // Leave flag unset so next load can retry
          }
        } else {
          window.localStorage.setItem(LEGACY_MIGRATED_KEY, "1");
        }
      }

      if (active && (!initialData || didImport)) {
        await fetchDiscussions();
      }
    })();

    return () => {
      active = false;
    };
  }, [fetchDiscussions, initialData, showToast]);

  // Real-time Firestore listener whenever Firestore is the active backend
  useEffect(() => {
    if (!isFirebaseConfigured || serverStorage !== "firestore") return undefined;
    const unsub = subscribeDiscussions(
      () => {
        fetchDiscussions();
      },
      () => {}
    );
    return unsub;
  }, [serverStorage, fetchDiscussions]);

  // Keep fresh on focus, tab visibility, and gentle background polling
  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const onFocus = () => fetchDiscussions();
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchDiscussions();
      }
    };

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchDiscussions();
      }
    }, POLL_INTERVAL_MS);

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [fetchDiscussions]);

  useEffect(() => {
    if (!composerOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setComposerOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [composerOpen]);

  // --- CRUD HANDLERS (ALL SERVER-AUTHORITATIVE) ---

  async function handleCreateThread(e) {
    e.preventDefault();
    setFormError("");
    if (title.trim().length < 5) {
      setFormError("Please enter a clear title (at least 5 characters).");
      return;
    }
    if (!body.trim() && !code.trim()) {
      setFormError("Write a question, note, or paste a code snippet.");
      return;
    }

    setSubmitting(true);
    try {
      const actorId = getActorId();
      const data = await apiRequest("/api/discussions", {
        method: "POST",
        actorId,
        body: {
          title: title.trim(),
          body: body.trim(),
          code,
          codeLang,
          category,
          lectureId,
          chapterTimestamp: chapterTimestamp.trim(),
          tags: tagsInput,
          authorName: currentAuthorName,
          authorAvatar: currentAuthorAvatar,
          authorUid: actorId,
          authorLevel: currentAuthorLevel,
        },
      });

      applyThreadUpdate(data.thread, data.stats);
      setServerStatus("connected");
      setServerError("");

      setTitle("");
      setBody("");
      setCode("");
      setTagsInput("");
      setChapterTimestamp("");
      setComposerTab("write");
      setComposerOpen(false);
      writeJsonStorage(DRAFT_COMPOSER_KEY, null);
      selectThread(data.thread.id);
      showToast("Discussion posted ✓");
    } catch (err) {
      setFormError(err?.message || "Failed to save discussion.");
      showToast(err?.message || "Failed to save discussion.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  function startEditThread(thread) {
    setEditTitle(thread.title || "");
    setEditBody(thread.body || "");
    setEditCode(thread.code || "");
    setEditCodeLang(thread.codeLang || "python");
    setEditCategory(thread.category || "question");
    setEditLectureId(thread.lectureId || "general");
    setEditTimestamp(thread.chapterTimestamp || "");
    setEditTags(Array.isArray(thread.tags) ? thread.tags.join(", ") : "");
    setEditThreadError("");
    setEditingThread(true);
  }

  async function handleSaveThreadEdit(e, thread) {
    e.preventDefault();
    setEditThreadError("");
    if (editTitle.trim().length < 5) {
      setEditThreadError("Title must be at least 5 characters.");
      return;
    }
    if (!editBody.trim() && !editCode.trim()) {
      setEditThreadError("Message or code snippet cannot be empty.");
      return;
    }
    setSavingThreadEdit(true);
    try {
      const data = await apiRequest(`/api/discussions/${thread.id}`, {
        method: "PATCH",
        actorId: getActorId(),
        body: {
          action: "edit",
          title: editTitle.trim(),
          body: editBody.trim(),
          code: editCode,
          codeLang: editCodeLang,
          category: editCategory,
          lectureId: editLectureId,
          chapterTimestamp: editTimestamp.trim(),
          tags: editTags,
        },
      });
      applyThreadUpdate(data.thread, data.stats);
      setEditingThread(false);
      showToast("Changes saved ✓");
    } catch (err) {
      setEditThreadError(err?.message || "Failed to save changes.");
    } finally {
      setSavingThreadEdit(false);
    }
  }

  async function handleToggleUpvote(threadId) {
    const actorId = getActorId();
    try {
      const data = await apiRequest(`/api/discussions/${threadId}`, {
        method: "PATCH",
        actorId,
        body: { action: "vote" },
      });
      applyThreadUpdate(data.thread, data.stats);
      setServerStatus("connected");
    } catch (err) {
      showToast(err?.message || "Could not update vote.", "error");
    }
  }

  async function handleToggleSolved(threadId) {
    try {
      const data = await apiRequest(`/api/discussions/${threadId}`, {
        method: "PATCH",
        actorId: getActorId(),
        body: { action: "toggleSolved" },
      });
      applyThreadUpdate(data.thread, data.stats);
      showToast(data.thread.solved ? "Marked as solved ✓" : "Reopened discussion");
    } catch (err) {
      showToast(err?.message || "Could not update status.", "error");
    }
  }

  async function handleDeleteThread(threadId) {
    try {
      const data = await apiRequest(`/api/discussions/${threadId}`, {
        method: "DELETE",
        actorId: getActorId(),
      });
      setThreads((prev) => prev.filter((t) => t.id !== threadId));
      if (data?.stats) setServerStats(data.stats);
      setConfirmDeleteThreadId(null);
      if (selectedId === threadId) selectThread(null);
      showToast("Discussion deleted");
    } catch (err) {
      showToast(err?.message || "Could not delete discussion.", "error");
      setConfirmDeleteThreadId(null);
    }
  }

  async function handleAddReply(e, thread) {
    e.preventDefault();
    setReplyError("");
    if (!replyBody.trim() && !replyCode.trim()) {
      setReplyError("Write a reply or attach a code snippet.");
      return;
    }

    setSubmittingReply(true);
    try {
      const actorId = getActorId();
      const data = await apiRequest(`/api/discussions/${thread.id}/replies`, {
        method: "POST",
        actorId,
        body: {
          body: replyBody.trim(),
          code: replyCode,
          codeLang: replyLang,
          authorName: currentAuthorName,
          authorAvatar: currentAuthorAvatar,
          authorUid: actorId,
          authorLevel: currentAuthorLevel,
        },
      });
      applyThreadUpdate(data.thread, data.stats);
      setReplyBody("");
      setReplyCode("");
      setReplyShowCode(false);
      const drafts = readJsonStorage(DRAFT_REPLIES_KEY, {});
      if (drafts && thread.id in drafts) {
        delete drafts[thread.id];
        writeJsonStorage(DRAFT_REPLIES_KEY, drafts);
      }
      showToast("Reply posted ✓");
    } catch (err) {
      setReplyError(err?.message || "Failed to post reply.");
      showToast(err?.message || "Failed to post reply.", "error");
    } finally {
      setSubmittingReply(false);
    }
  }

  function startReplyTo(reply) {
    setEditingReplyId(null);
    setConfirmDeleteReplyId(null);
    if (replyingToId === reply.id) {
      setReplyingToId(null);
      return;
    }
    setReplyingToId(reply.id);
    setChildReplyBody("");
    setChildReplyCode("");
    setChildReplyLang("python");
    setChildReplyShowCode(false);
    setChildReplyError("");
  }

  async function handleAddChildReply(e, thread, parentReplyId) {
    e.preventDefault();
    setChildReplyError("");
    if (!childReplyBody.trim() && !childReplyCode.trim()) {
      setChildReplyError("Write a reply or attach a code snippet.");
      return;
    }

    setSubmittingChildReply(true);
    try {
      const actorId = getActorId();
      const data = await apiRequest(`/api/discussions/${thread.id}/replies`, {
        method: "POST",
        actorId,
        body: {
          parentReplyId,
          body: childReplyBody.trim(),
          code: childReplyCode,
          codeLang: childReplyLang,
          authorName: currentAuthorName,
          authorAvatar: currentAuthorAvatar,
          authorUid: actorId,
          authorLevel: currentAuthorLevel,
        },
      });
      applyThreadUpdate(data.thread, data.stats);
      setReplyingToId(null);
      setChildReplyBody("");
      setChildReplyCode("");
      setChildReplyShowCode(false);
      showToast("Reply posted ✓");
    } catch (err) {
      setChildReplyError(err?.message || "Failed to post reply.");
      showToast(err?.message || "Failed to post reply.", "error");
    } finally {
      setSubmittingChildReply(false);
    }
  }

  function startEditReply(reply) {
    setReplyingToId(null);
    setEditingReplyId(reply.id);
    setEditReplyBody(reply.body || "");
    setEditReplyCode(reply.code || "");
    setEditReplyLang(reply.codeLang || "python");
    setEditReplyError("");
  }

  async function handleSaveReplyEdit(e, thread, replyId) {
    e.preventDefault();
    setEditReplyError("");
    if (!editReplyBody.trim() && !editReplyCode.trim()) {
      setEditReplyError("Reply cannot be empty.");
      return;
    }
    setSavingReplyEdit(true);
    try {
      const data = await apiRequest(
        `/api/discussions/${thread.id}/replies/${replyId}`,
        {
          method: "PATCH",
          actorId: getActorId(),
          body: {
            action: "edit",
            body: editReplyBody.trim(),
            code: editReplyCode,
            codeLang: editReplyLang,
          },
        }
      );
      applyThreadUpdate(data.thread, data.stats);
      setEditingReplyId(null);
      showToast("Reply updated ✓");
    } catch (err) {
      setEditReplyError(err?.message || "Failed to update reply.");
    } finally {
      setSavingReplyEdit(false);
    }
  }

  async function handleAcceptReply(thread, replyId) {
    try {
      const data = await apiRequest(`/api/discussions/${thread.id}`, {
        method: "PATCH",
        actorId: getActorId(),
        body: { action: "acceptReply", replyId },
      });
      applyThreadUpdate(data.thread, data.stats);
      showToast(
        data.thread.acceptedReplyId === replyId
          ? "Accepted answer marked ✓"
          : "Answer unmarked"
      );
    } catch (err) {
      showToast(err?.message || "Could not update accepted answer.", "error");
    }
  }

  async function handleDeleteReply(thread, replyId) {
    try {
      const data = await apiRequest(
        `/api/discussions/${thread.id}/replies/${replyId}`,
        {
          method: "DELETE",
          actorId: getActorId(),
        }
      );
      applyThreadUpdate(data.thread, data.stats);
      setConfirmDeleteReplyId(null);
      showToast("Reply deleted");
    } catch (err) {
      showToast(err?.message || "Could not delete reply.", "error");
      setConfirmDeleteReplyId(null);
    }
  }

  async function handleUpvoteReply(thread, replyId) {
    try {
      const data = await apiRequest(
        `/api/discussions/${thread.id}/replies/${replyId}`,
        {
          method: "PATCH",
          actorId: getActorId(),
          body: { action: "vote" },
        }
      );
      applyThreadUpdate(data.thread, data.stats);
    } catch (err) {
      showToast(err?.message || "Could not update vote.", "error");
    }
  }

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = threads.filter((t) => {
      if (activeCategory !== "all" && t.category !== activeCategory) {
        return false;
      }
      if (activeLecture !== "all" && t.lectureId !== activeLecture) {
        return false;
      }
      if (!q) return true;
      return (
        (t.title || "").toLowerCase().includes(q) ||
        (t.body || "").toLowerCase().includes(q) ||
        (t.code || "").toLowerCase().includes(q) ||
        (t.authorName || "").toLowerCase().includes(q) ||
        (Array.isArray(t.tags) &&
          t.tags.some((tag) => tag.toLowerCase().includes(q)))
      );
    });

    return [...list].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      if (sortBy === "votes") return (b.upvotes || 0) - (a.upvotes || 0);
      if (sortBy === "replies") {
        return (b.replies?.length || 0) - (a.replies?.length || 0);
      }
      if (sortBy === "unanswered") {
        const aUn = (a.replies?.length || 0) === 0 ? 1 : 0;
        const bUn = (b.replies?.length || 0) === 0 ? 1 : 0;
        if (bUn !== aUn) return bUn - aUn;
      }
      return (b.createdAtMs || 0) - (a.createdAtMs || 0);
    });
  }, [threads, activeCategory, activeLecture, searchQuery, sortBy]);

  const selectedThread = useMemo(
    () => threads.find((t) => t.id === selectedId) || null,
    [threads, selectedId]
  );

  const stats = useMemo(
    () => serverStats || computeStatsLocal(threads),
    [serverStats, threads]
  );

  // --- THREAD DETAIL VIEW ---
  if (selectedThread) {
    const cat = getCategoryMeta(selectedThread.category);
    const lec = getLectureMeta(selectedThread.lectureId);
    const isAuthor = selectedThread.authorUid === voterId;
    const hasVoted = (selectedThread.upvotedBy || []).includes(voterId);
    const tsSeconds = parseTimestampSeconds(selectedThread.chapterTimestamp);
    const watchUrl = lec.youtubeId
      ? `https://www.youtube.com/watch?v=${lec.youtubeId}${
          tsSeconds > 0 ? `&t=${tsSeconds}s` : ""
        }`
      : "";
    const { roots: rootReplies, childrenByParent, byId: replyById } =
      buildReplyTree(selectedThread.replies, selectedThread.acceptedReplyId);
    const activeReplyCount = (selectedThread.replies || []).filter(
      (r) => !r.deleted
    ).length;

    const renderReplyNode = (reply, depth = 0) => {
      const isAccepted =
        !reply.deleted && reply.id === selectedThread.acceptedReplyId;
      const isReplyAuthor = !reply.deleted && reply.authorUid === voterId;
      const canDeleteReply = !reply.deleted && (isReplyAuthor || isAuthor);
      const votedReply =
        !reply.deleted && (reply.upvotedBy || []).includes(voterId);
      const isEditingThisReply = editingReplyId === reply.id;
      const isReplyingHere = replyingToId === reply.id;
      const parentReply =
        reply.parentReplyId ? replyById.get(reply.parentReplyId) : null;
      const children = childrenByParent.get(reply.id) || [];
      const shouldIndent = depth < 3;

      return (
        <div key={reply.id} className={depth === 0 ? "space-y-3" : "space-y-2.5"}>
          <div
            className={`rounded-xl border transition ${
              depth === 0 ? "p-5 shadow-sm" : "p-4"
            } ${
              reply.deleted
                ? "border-slate-200 bg-slate-50/70"
                : isAccepted
                  ? "border-emerald-300 bg-emerald-50/40"
                  : depth > 0
                    ? "border-slate-200/90 bg-slate-50/40"
                    : "border-slate-200 bg-white"
            }`}
          >
            {reply.deleted ? (
              <p className="text-xs italic text-slate-400">
                This reply was deleted.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <AvatarChip
                      name={reply.authorName}
                      avatar={reply.authorAvatar}
                    />
                    <div className="leading-tight">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="text-xs font-bold"
                          style={{ color: getLevelNameColor(reply.authorLevel) }}
                        >
                          {reply.authorName}
                        </span>
                        {reply.authorLevel && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-slate-600">
                            {reply.authorLevel}
                          </span>
                        )}
                        {isAccepted && (
                          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                            ✓ Accepted Answer
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {formatRelativeTime(reply.createdAtMs)}
                        {reply.editedAtMs ? " · edited" : ""}
                        {parentReply && !parentReply.deleted && depth > 0 ? (
                          <span className="text-slate-400">
                            {" "}
                            · replying to{" "}
                            <span className="font-medium text-slate-600">
                              {parentReply.authorName}
                            </span>
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleUpvoteReply(selectedThread, reply.id)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                        votedReply
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-400"
                      }`}
                    >
                      ▲ {reply.upvotes || 0}
                    </button>
                    <button
                      type="button"
                      onClick={() => startReplyTo(reply)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                        isReplyingHere
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:text-slate-900"
                      }`}
                    >
                      Reply
                    </button>
                    {isAuthor && depth === 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          handleAcceptReply(selectedThread, reply.id)
                        }
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                          isAccepted
                            ? "border-emerald-300 bg-emerald-100 text-emerald-800"
                            : "border-slate-200 bg-white text-slate-600 hover:border-emerald-400 hover:text-emerald-700"
                        }`}
                      >
                        {isAccepted ? "Unmark" : "Accept"}
                      </button>
                    )}
                    {isReplyAuthor && !isEditingThisReply && (
                      <button
                        type="button"
                        onClick={() => startEditReply(reply)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
                      >
                        Edit
                      </button>
                    )}
                    {canDeleteReply &&
                      (confirmDeleteReplyId === reply.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteReply(selectedThread, reply.id)
                            }
                            className="rounded-md border border-rose-500 bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteReplyId(null)}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteReplyId(reply.id)}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-rose-600 transition hover:border-rose-300 hover:bg-rose-50"
                        >
                          Delete
                        </button>
                      ))}
                  </div>
                </div>

                {isEditingThisReply ? (
                  <form
                    onSubmit={(e) =>
                      handleSaveReplyEdit(e, selectedThread, reply.id)
                    }
                    className="mt-3.5 space-y-2.5"
                  >
                    <textarea
                      rows={3}
                      value={editReplyBody}
                      onChange={(e) => setEditReplyBody(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                    <div className="overflow-hidden rounded-xl border border-slate-300 bg-slate-950">
                      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5">
                        <span className="font-mono text-[10px] font-semibold uppercase text-slate-400">
                          Code snippet (optional)
                        </span>
                        <select
                          value={editReplyLang}
                          onChange={(e) => setEditReplyLang(e.target.value)}
                          className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-100 focus:outline-none"
                        >
                          {CODE_LANGS.map((l) => (
                            <option key={l} value={l}>
                              {l}
                            </option>
                          ))}
                        </select>
                      </div>
                      <textarea
                        rows={4}
                        value={editReplyCode}
                        onChange={(e) => setEditReplyCode(e.target.value)}
                        className="w-full resize-y bg-slate-950 p-3 font-mono text-xs text-slate-100 focus:outline-none"
                      />
                    </div>
                    {editReplyError && (
                      <p className="text-xs font-medium text-rose-600">
                        {editReplyError}
                      </p>
                    )}
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingReplyId(null)}
                        className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingReplyEdit}
                        className="btn-primary rounded-md px-4 py-1.5 text-xs font-semibold disabled:opacity-60"
                      >
                        {savingReplyEdit ? "Saving…" : "Save"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="mt-3">
                    <FormattedText text={reply.body} />
                    <CodeBlock code={reply.code} lang={reply.codeLang} />
                  </div>
                )}

                {isReplyingHere && (
                  <form
                    onSubmit={(e) =>
                      handleAddChildReply(e, selectedThread, reply.id)
                    }
                    className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-700">
                        Replying to{" "}
                        <span className="text-slate-900">
                          {reply.authorName}
                        </span>
                      </p>
                      {!user && (
                        <input
                          type="text"
                          maxLength={40}
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="Your name (optional)"
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                        />
                      )}
                    </div>

                    <textarea
                      rows={3}
                      autoFocus
                      value={childReplyBody}
                      onChange={(e) => setChildReplyBody(e.target.value)}
                      placeholder={`Write a reply to ${reply.authorName}…`}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                    />

                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => setChildReplyShowCode((v) => !v)}
                        className="text-[11px] font-semibold text-indigo-700 transition hover:text-indigo-900"
                      >
                        {childReplyShowCode
                          ? "− Hide code snippet"
                          : "+ Attach code snippet"}
                      </button>

                      {childReplyShowCode && (
                        <div className="mt-2 overflow-hidden rounded-lg border border-slate-300 bg-slate-950">
                          <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1">
                            <span className="font-mono text-[10px] font-semibold uppercase text-slate-400">
                              Code snippet
                            </span>
                            <select
                              value={childReplyLang}
                              onChange={(e) =>
                                setChildReplyLang(e.target.value)
                              }
                              className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-100 focus:outline-none"
                            >
                              {CODE_LANGS.map((l) => (
                                <option key={l} value={l}>
                                  {l}
                                </option>
                              ))}
                            </select>
                          </div>
                          <textarea
                            rows={4}
                            value={childReplyCode}
                            onChange={(e) => setChildReplyCode(e.target.value)}
                            placeholder="Paste Python, PyTorch, error traceback, SQL, etc."
                            className="w-full resize-y bg-slate-950 p-2.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                          />
                        </div>
                      )}
                    </div>

                    {childReplyError && (
                      <p className="mt-2 text-xs font-medium text-rose-600">
                        {childReplyError}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500">
                        Posting as{" "}
                        <strong
                          style={{ color: getLevelNameColor(currentAuthorLevel) }}
                        >
                          {currentAuthorName}
                        </strong>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReplyingToId(null)}
                          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-900"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={submittingChildReply}
                          className="btn-primary rounded-md px-4 py-1.5 text-xs font-semibold disabled:opacity-60"
                        >
                          {submittingChildReply ? "Posting…" : "Post Reply"}
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>

          {children.length > 0 && (
            <div
              className={
                shouldIndent
                  ? "ml-3 space-y-2.5 border-l-2 border-slate-200 pl-3 sm:ml-6 sm:pl-5"
                  : "space-y-2.5"
              }
            >
              {children.map((child) => renderReplyNode(child, depth + 1))}
            </div>
          )}
        </div>
      );
    };

    return (
      <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 md:py-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => selectThread(null)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-slate-900"
          >
            <span aria-hidden="true">←</span>
            <span>All discussions</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                const ok = await copyText(window.location.href);
                showToast(
                  ok ? "Link copied ✓" : "Could not copy link",
                  ok ? "default" : "error"
                );
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900"
            >
              Copy link
            </button>
            {isAuthor && !editingThread && (
              <>
                <button
                  type="button"
                  onClick={() => startEditThread(selectedThread)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleSolved(selectedThread.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    selectedThread.solved
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : "border-slate-300 bg-white text-slate-700 hover:border-slate-900"
                  }`}
                >
                  {selectedThread.solved ? "✓ Solved" : "Mark solved"}
                </button>
                {!selectedThread.pinned &&
                  (confirmDeleteThreadId === selectedThread.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDeleteThread(selectedThread.id)}
                        className="rounded-lg border border-rose-500 bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteThreadId(null)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-slate-900"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDeleteThreadId(selectedThread.id)
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:border-rose-400 hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  ))}
              </>
            )}
          </div>
        </div>

        {/* Main Post Card */}
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {editingThread ? (
            <form
              onSubmit={(e) => handleSaveThreadEdit(e, selectedThread)}
              className="space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  Edit discussion
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingThread(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900"
                >
                  Cancel
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setEditCategory(c.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      editCategory === c.id
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-400"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  value={editLectureId}
                  onChange={(e) => setEditLectureId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none sm:col-span-2"
                >
                  {LECTURE_OPTIONS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.short}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  maxLength={12}
                  value={editTimestamp}
                  onChange={(e) => setEditTimestamp(e.target.value)}
                  placeholder="Timestamp e.g. 14:30"
                  className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <input
                type="text"
                maxLength={140}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
              />

              <textarea
                rows={5}
                value={editBody}
                onChange={(e) => setEditBody(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />

              <div className="overflow-hidden rounded-xl border border-slate-300 bg-slate-950">
                <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Code Snippet
                  </span>
                  <select
                    value={editCodeLang}
                    onChange={(e) => setEditCodeLang(e.target.value)}
                    className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-100 focus:outline-none"
                  >
                    {CODE_LANGS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={4}
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  className="w-full resize-y bg-slate-950 p-3 font-mono text-xs text-slate-100 focus:outline-none"
                />
              </div>

              <input
                type="text"
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
                placeholder="Tags (comma-separated)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />

              {editThreadError && (
                <p className="text-xs font-medium text-rose-600">
                  {editThreadError}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingThread(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingThreadEdit}
                  className="btn-primary rounded-lg px-5 py-2 text-xs font-semibold disabled:opacity-60"
                >
                  {savingThreadEdit ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {selectedThread.pinned && (
                  <span className="rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-700">
                    Pinned
                  </span>
                )}
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cat.pill}`}
                >
                  {cat.label}
                </span>
                {selectedThread.solved && (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    ✓ Solved
                  </span>
                )}
                {watchUrl ? (
                  <a
                    href={watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
                  >
                    {lec.short}
                    {selectedThread.chapterTimestamp
                      ? ` · ${selectedThread.chapterTimestamp}`
                      : ""}{" "}
                    ↗
                  </a>
                ) : (
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    {lec.short}
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {selectedThread.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <AvatarChip
                    name={selectedThread.authorName}
                    avatar={selectedThread.authorAvatar}
                  />
                  <div className="leading-tight">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="text-xs font-bold"
                        style={{ color: getLevelNameColor(selectedThread.authorLevel) }}
                      >
                        {selectedThread.authorName}
                      </span>
                      {selectedThread.authorLevel && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-slate-600">
                          {selectedThread.authorLevel}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {formatRelativeTime(selectedThread.createdAtMs)}
                      {selectedThread.editedAtMs ? " · edited" : ""}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleUpvote(selectedThread.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    hasVoted
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:border-slate-900"
                  }`}
                >
                  <span aria-hidden="true">▲</span>
                  <span>{selectedThread.upvotes || 0}</span>
                </button>
              </div>

              <div className="mt-5">
                <FormattedText text={selectedThread.body} />
                <CodeBlock
                  code={selectedThread.code}
                  lang={selectedThread.codeLang}
                />
              </div>

              {Array.isArray(selectedThread.tags) &&
                selectedThread.tags.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {selectedThread.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-600"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
            </>
          )}
        </article>

        {/* Replies List */}
        <div className="mt-8 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
              Discussion ({activeReplyCount})
            </h2>
            <span className="text-xs text-slate-500">
              Click <strong className="text-slate-700">Reply</strong> on any
              comment to respond directly
            </span>
          </div>

          {rootReplies.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-8 text-center text-sm text-slate-500">
              No replies yet — share an answer, idea, or code fix below.
            </div>
          ) : (
            <div className="space-y-4">
              {rootReplies.map((reply) => renderReplyNode(reply, 0))}
            </div>
          )}
        </div>

        {/* Reply Composer */}
        <form
          onSubmit={(e) => handleAddReply(e, selectedThread)}
          className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Add a reply</h3>
            {!user && (
              <input
                type="text"
                maxLength={40}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Your name (optional)"
                className="rounded-md border border-slate-300 px-2.5 py-1 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            )}
          </div>

          <textarea
            rows={4}
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            placeholder="Share your answer, explanation, or follow-up. Supports **bold**, `inline code`, and ```python code blocks```."
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />

          <div className="mt-3">
            <button
              type="button"
              onClick={() => setReplyShowCode((v) => !v)}
              className="text-xs font-semibold text-indigo-700 transition hover:text-indigo-900"
            >
              {replyShowCode ? "− Hide code snippet" : "+ Attach code snippet"}
            </button>

            {replyShowCode && (
              <div className="mt-2 overflow-hidden rounded-xl border border-slate-300 bg-slate-950">
                <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5">
                  <span className="font-mono text-[10px] font-semibold uppercase text-slate-400">
                    Code snippet
                  </span>
                  <select
                    value={replyLang}
                    onChange={(e) => setReplyLang(e.target.value)}
                    className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-100 focus:outline-none"
                  >
                    {CODE_LANGS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={5}
                  value={replyCode}
                  onChange={(e) => setReplyCode(e.target.value)}
                  placeholder="Paste Python, PyTorch, error traceback, SQL, etc."
                  className="w-full resize-y bg-slate-950 p-3 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          {replyError && (
            <p className="mt-2 text-xs font-medium text-rose-600">
              {replyError}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500">
              Posting as{" "}
              <strong style={{ color: getLevelNameColor(currentAuthorLevel) }}>
                {currentAuthorName}
              </strong>
            </p>
            <button
              type="submit"
              disabled={submittingReply}
              className="btn-primary rounded-lg px-5 py-2 text-xs font-semibold disabled:opacity-60"
            >
              {submittingReply ? "Posting…" : "Post Reply"}
            </button>
          </div>
        </form>

        {toast && (
          <div
            role="status"
            className={`fixed bottom-5 right-5 z-50 rounded-lg px-4 py-2.5 text-xs font-semibold text-white shadow-lg ${
              toastTone === "error" ? "bg-rose-600" : "bg-slate-900"
            }`}
          >
            {toast}
          </div>
        )}
      </section>
    );
  }

  // --- MAIN DISCUSSIONS LIST VIEW ---
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-10">
      {/* Top Action Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Discussions
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ask lecture questions, debug PyTorch code, share notes, and help
            fellow learners.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="btn-primary shrink-0 rounded-lg px-5 py-2.5 text-sm font-semibold"
        >
          + New Discussion
        </button>
      </div>

      {/* Connection Error Banner */}
      {serverStatus === "error" && serverError && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          <span>Couldn&apos;t load discussions right now. Please try again.</span>
          <button
            type="button"
            onClick={() => fetchDiscussions()}
            className="rounded-md border border-rose-300 bg-white px-3 py-1 font-semibold text-rose-700 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main Layout */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Sidebar: Filters & Stats */}
        <aside className="space-y-4 lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
              Categories
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5 lg:flex-col lg:gap-1">
              {CATEGORIES.map((c) => {
                const active = activeCategory === c.id;
                const count =
                  stats.categories?.[c.id] ??
                  (c.id === "all"
                    ? threads.length
                    : threads.filter((t) => t.category === c.id).length);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveCategory(c.id)}
                    className={`flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? "bg-slate-900 text-white"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span>{c.label}</span>
                    <span
                      className={`ml-2 font-mono text-[10px] ${
                        active ? "text-slate-300" : "text-slate-400"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
              Filter by Lecture
            </p>
            <select
              value={activeLecture}
              onChange={(e) => setActiveLecture(e.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
            >
              <option value="all">All Lectures</option>
              {LECTURE_OPTIONS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.short}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white p-3.5 text-center shadow-sm">
            <div>
              <p className="text-base font-bold text-slate-900">
                {stats.total}
              </p>
              <p className="font-mono text-[9px] uppercase text-slate-500">
                Topics
              </p>
            </div>
            <div>
              <p className="text-base font-bold text-slate-900">
                {stats.totalReplies}
              </p>
              <p className="font-mono text-[9px] uppercase text-slate-500">
                Replies
              </p>
            </div>
            <div>
              <p className="text-base font-bold text-emerald-700">
                {stats.solvedCount}
              </p>
              <p className="font-mono text-[9px] uppercase text-slate-500">
                Solved
              </p>
            </div>
          </div>

          {!user && isFirebaseConfigured && (
            <button
              type="button"
              onClick={loginWithGoogle}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-sm transition hover:border-slate-900"
            >
              Sign in with Google for rank badge
            </button>
          )}
        </aside>

        {/* Right Thread List */}
        <div className="space-y-4 lg:col-span-9">
          {/* Search + Sort Bar */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions, code snippets, tags, or authors…"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort discussions"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 focus:border-slate-900 focus:outline-none"
            >
              <option value="latest">Latest</option>
              <option value="votes">Most Upvoted</option>
              <option value="replies">Most Discussed</option>
              <option value="unanswered">Unanswered First</option>
            </select>
          </div>

          {/* Threads */}
          {serverStatus === "connecting" && threads.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
              Loading discussions…
            </div>
          ) : filteredThreads.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <p className="text-sm font-semibold text-slate-800">
                No discussions match your filter.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try clearing search filters or start a new thread.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory("all");
                  setActiveLecture("all");
                  setSearchQuery("");
                }}
                className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredThreads.map((t) => {
                const cat = getCategoryMeta(t.category);
                const lec = getLectureMeta(t.lectureId);
                const hasVoted = (t.upvotedBy || []).includes(voterId);
                const replyCount = (t.replies || []).filter(
                  (r) => !r.deleted
                ).length;
                return (
                  <article
                    key={t.id}
                    className="group flex gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow-md sm:gap-4 sm:p-5"
                  >
                    {/* Upvote column */}
                    <button
                      type="button"
                      onClick={() => handleToggleUpvote(t.id)}
                      aria-label={`Upvote ${t.title}`}
                      className={`flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-lg border text-xs font-bold transition ${
                        hasVoted
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400"
                      }`}
                    >
                      <span className="text-[10px] leading-none">▲</span>
                      <span className="mt-1 font-mono text-xs">
                        {t.upvotes || 0}
                      </span>
                    </button>

                    {/* Body column */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {t.pinned && (
                          <span className="rounded-full bg-slate-900 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
                            Pinned
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${cat.pill}`}
                        >
                          {cat.label}
                        </span>
                        {t.solved && (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            ✓ Solved
                          </span>
                        )}
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                          {lec.short}
                          {t.chapterTimestamp ? ` · ${t.chapterTimestamp}` : ""}
                        </span>
                        {t.code?.trim() && (
                          <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-emerald-300">
                            &lt;/&gt; {t.codeLang || "code"}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => selectThread(t.id)}
                        className="mt-1.5 block text-left"
                      >
                        <h2 className="text-base font-bold leading-snug text-slate-900 transition group-hover:text-rose-600">
                          {t.title}
                        </h2>
                      </button>

                      {t.body && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                          {t.body.replace(/```[\s\S]*?```/g, "[code snippet]")}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="font-semibold"
                            style={{ color: getLevelNameColor(t.authorLevel) }}
                          >
                            {t.authorName}
                          </span>
                          {t.authorLevel && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-slate-500">
                              {t.authorLevel}
                            </span>
                          )}
                          <span>
                            · {formatRelativeTime(t.createdAtMs)}
                            {t.editedAtMs ? " · edited" : ""}
                          </span>
                          {Array.isArray(t.tags) &&
                            t.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="hidden font-mono text-[10px] text-slate-400 sm:inline"
                              >
                                #{tag}
                              </span>
                            ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => selectThread(t.id)}
                          className="font-semibold text-slate-700 transition hover:text-rose-600"
                        >
                          {replyCount} {replyCount === 1 ? "reply" : "replies"} →
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* NEW DISCUSSION COMPOSER MODAL */}
      {composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Start a new discussion"
          onClick={() => setComposerOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleCreateThread}
            onClick={(e) => e.stopPropagation()}
            className="my-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Start a new discussion
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Ask about any lecture, paste code to debug, or share what you
                  built.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close composer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-sm text-slate-500 transition hover:border-slate-400 hover:text-slate-900"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Category Pills */}
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Category
                </label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategory(c.id)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        category === c.id
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-400"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Lecture + Timestamp */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="disc-lecture"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Lecture
                  </label>
                  <select
                    id="disc-lecture"
                    value={lectureId}
                    onChange={(e) => setLectureId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  >
                    {LECTURE_OPTIONS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.short}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="disc-ts"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Timestamp{" "}
                    <span className="font-normal text-slate-400">(opt.)</span>
                  </label>
                  <input
                    id="disc-ts"
                    type="text"
                    maxLength={12}
                    value={chapterTimestamp}
                    onChange={(e) => setChapterTimestamp(e.target.value)}
                    placeholder="e.g. 14:30"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              {/* Title */}
              <div>
                <label
                  htmlFor="disc-title"
                  className="text-xs font-semibold text-slate-700"
                >
                  Title
                </label>
                <input
                  id="disc-title"
                  type="text"
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Why does softmax overflow without subtracting max?"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>

              {/* Write / Preview tabs */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="disc-body"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Message
                  </label>
                  <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setComposerTab("write")}
                      className={`rounded px-2.5 py-0.5 ${
                        composerTab === "write"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500"
                      }`}
                    >
                      Write
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposerTab("preview")}
                      className={`rounded px-2.5 py-0.5 ${
                        composerTab === "preview"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500"
                      }`}
                    >
                      Preview
                    </button>
                  </div>
                </div>

                {composerTab === "write" ? (
                  <textarea
                    id="disc-body"
                    rows={4}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Explain what you're stuck on or sharing. Supports **bold**, `inline code`, and ```python code blocks```."
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                ) : (
                  <div className="min-h-[108px] rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                    {body.trim() || code.trim() ? (
                      <>
                        <FormattedText text={body} />
                        <CodeBlock code={code} lang={codeLang} />
                      </>
                    ) : (
                      <p className="text-xs text-slate-400">
                        Nothing to preview yet.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Dedicated Code Snippet Box */}
              {composerTab === "write" && (
                <div className="overflow-hidden rounded-xl border border-slate-300 bg-slate-950">
                  <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Code Snippet (optional)
                    </span>
                    <select
                      value={codeLang}
                      onChange={(e) => setCodeLang(e.target.value)}
                      className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-100 focus:outline-none"
                    >
                      {CODE_LANGS.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={4}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Paste Python, PyTorch, error traceback, SQL, or bash command…"
                    className="w-full resize-y bg-slate-950 p-3 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              )}

              {/* Tags + Guest Name */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="disc-tags"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Tags{" "}
                    <span className="font-normal text-slate-400">
                      (comma-separated)
                    </span>
                  </label>
                  <input
                    id="disc-tags"
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="pytorch, softmax, loss"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                {!user && (
                  <div>
                    <label
                      htmlFor="disc-name"
                      className="text-xs font-semibold text-slate-700"
                    >
                      Your name{" "}
                      <span className="font-normal text-slate-400">(opt.)</span>
                    </label>
                    <input
                      id="disc-name"
                      type="text"
                      maxLength={40}
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Learner"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </div>

            {formError && (
              <p className="mt-3 text-xs font-medium text-rose-600">
                {formError}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="text-[11px] text-slate-500">
                Posting as{" "}
                <strong style={{ color: getLevelNameColor(currentAuthorLevel) }}>
                  {currentAuthorName}
                </strong>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary rounded-lg px-5 py-2 text-xs font-semibold disabled:opacity-60"
                >
                  {submitting ? "Saving…" : "Post Discussion"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 rounded-lg px-4 py-2.5 text-xs font-semibold text-white shadow-lg ${
            toastTone === "error" ? "bg-rose-600" : "bg-slate-900"
          }`}
        >
          {toast}
        </div>
      )}
    </section>
  );
}
