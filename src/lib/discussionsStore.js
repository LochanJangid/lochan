import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import rawVideos from "../data/videos.json";
import {
  FirestoreRestError,
  firestoreDeleteDoc,
  firestoreGetDoc,
  firestoreListCollection,
  firestoreSetDoc,
  getFirebaseServerConfig,
  getLastFirestoreError,
  isFirestoreDisabledByEnv,
  isFirestoreTemporarilySkipped,
  markFirestoreHealthy,
  markFirestoreUnavailable,
} from "./firebaseFirestoreRest";

export const ALLOWED_CATEGORIES = ["question", "code", "lecture", "showcase"];
export const ALLOWED_LANGS = [
  "python",
  "javascript",
  "bash",
  "sql",
  "json",
  "text",
];
export const ALLOWED_SORTS = ["latest", "votes", "replies", "unanswered"];

const ALLOWED_LECTURE_IDS = new Set([
  "general",
  ...rawVideos.map((v) => v.youtubeId),
]);

const MAX_TITLE = 140;
const MAX_BODY = 5000;
const MAX_REPLY_BODY = 4000;
const MAX_CODE = 8000;
const MAX_TAGS = 4;
const MAX_TAG_LEN = 24;
const MAX_NAME = 50;
const MAX_LEVEL = 24;
const MAX_TIMESTAMP = 12;
const MAX_AVATAR_URL = 500;
const MAX_AVATAR_DATA_URL = 220000;
const MAX_THREADS = 2000;
const MAX_REPLIES_PER_THREAD = 500;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,100}$/;

const STARTER_THREADS = [
  {
    id: "seed-backprop-debug",
    title:
      "Stuck on vanishing gradients or exploding loss in manual backprop? Share your code here",
    body: "Drop your forward/backward pass snippet, the learning rate you used, and what loss curve you are seeing. Include the lecture timestamp if you want to pinpoint the exact derivation step.",
    code: `# Quick sanity check for gradient shapes
for name, (param, grad) in params.items():
    assert param.shape == grad.shape, f"{name}: {param.shape} != {grad.shape}"
    print(f"{name:8s} | norm={float((grad**2).sum()**0.5):.4f}")`,
    codeLang: "python",
    category: "code",
    lectureId: "wRuelk58hdU",
    chapterTimestamp: "",
    tags: ["backprop", "debugging", "pytorch"],
    authorName: "Lochan Jangid",
    authorUid: "host",
    authorLevel: "HOST",
    pinned: true,
    solved: false,
    acceptedReplyId: null,
    upvotes: 1,
    upvotedBy: ["host"],
    createdAtMs: 1735000003000,
    updatedAtMs: 1735000003000,
    editedAtMs: null,
    replies: [],
  },
  {
    id: "seed-rag-rrf",
    title: "What chunk size + RRF k value worked best on your own documents?",
    body: "In **RAG: Zero to Hero**, we used overlapping chunks and fused rewritten queries with `1 / (k + rank)`. Post your chunk size, overlap, and retrieval observations so others can compare.",
    code: `def rrf_score(rankings, k=60):
    scores = {}
    for ranked_docs in rankings:
        for rank, doc_id in enumerate(ranked_docs, start=1):
            scores[doc_id] = scores.get(doc_id, 0.0) + 1.0 / (k + rank)
    return sorted(scores.items(), key=lambda x: x[1], reverse=True)`,
    codeLang: "python",
    category: "lecture",
    lectureId: "aenpTk8blIs",
    chapterTimestamp: "01:10:00",
    tags: ["rag", "rrf", "chunking"],
    authorName: "Lochan Jangid",
    authorUid: "host",
    authorLevel: "HOST",
    pinned: true,
    solved: false,
    acceptedReplyId: null,
    upvotes: 1,
    upvotedBy: ["host"],
    createdAtMs: 1735000002000,
    updatedAtMs: 1735000002000,
    editedAtMs: null,
    replies: [],
  },
  {
    id: "seed-gd-questions",
    title:
      "Ask anything about Linear Regression, feature scaling, and Gradient Descent",
    body: "Confused why unscaled features oscillate wildly or how the partial derivative wrt `w` and `b` drops out? Ask below — no question is too basic.",
    code: "",
    codeLang: "python",
    category: "question",
    lectureId: "D8Exwj1_yEQ",
    chapterTimestamp: "",
    tags: ["gradient-descent", "math", "beginner"],
    authorName: "Lochan Jangid",
    authorUid: "host",
    authorLevel: "HOST",
    pinned: true,
    solved: false,
    acceptedReplyId: null,
    upvotes: 1,
    upvotedBy: ["host"],
    createdAtMs: 1735000001000,
    updatedAtMs: 1735000001000,
    editedAtMs: null,
    replies: [],
  },
];

export class StoreError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "StoreError";
    this.status = status;
  }
}

function getDataDir() {
  if (process.env.DISCUSSIONS_DATA_DIR) return process.env.DISCUSSIONS_DATA_DIR;
  if (process.env.VERCEL) return "/tmp/lochan-discussions";
  return path.join(process.cwd(), "data");
}

function getDbPath() {
  return path.join(getDataDir(), "discussions.json");
}

let writeQueue = Promise.resolve();

function withLock(fn) {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => {});
  return next;
}

function createInitialDb() {
  return {
    version: 1,
    updatedAtMs: Date.now(),
    avatars: {},
    threads: STARTER_THREADS.map((t) => ({ ...t, replies: [] })),
  };
}

function sanitizeString(value, maxLen) {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n/g, "\n").slice(0, maxLen);
}

export function sanitizeId(value, fallback = "") {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return SAFE_ID_RE.test(trimmed) ? trimmed : fallback;
}

function sanitizeAvatar(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (trimmed.startsWith("https://") && trimmed.length <= MAX_AVATAR_URL) {
    return trimmed;
  }
  if (
    trimmed.startsWith("data:image/") &&
    trimmed.length <= MAX_AVATAR_DATA_URL
  ) {
    return trimmed;
  }
  return "";
}

function sanitizeTags(rawTags) {
  const source = Array.isArray(rawTags)
    ? rawTags
    : typeof rawTags === "string"
      ? rawTags.split(",")
      : [];
  const seen = new Set();
  const out = [];
  for (const raw of source) {
    if (typeof raw !== "string") continue;
    const clean = raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "")
      .slice(0, MAX_TAG_LEN);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
    if (out.length >= MAX_TAGS) break;
  }
  return out;
}

function sanitizeCategory(val) {
  return ALLOWED_CATEGORIES.includes(val) ? val : "question";
}

function sanitizeLang(val) {
  return ALLOWED_LANGS.includes(val) ? val : "python";
}

function sanitizeLectureId(val) {
  return typeof val === "string" && ALLOWED_LECTURE_IDS.has(val)
    ? val
    : "general";
}

function sanitizeTimestamp(val) {
  const s = sanitizeString(val, MAX_TIMESTAMP).trim();
  if (!s) return "";
  return /^\d{1,2}(:\d{2}){1,2}$/.test(s) ? s : "";
}

function sanitizeVoterList(rawList) {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set();
  for (const v of rawList) {
    const id = sanitizeId(v);
    if (id) seen.add(id);
  }
  return Array.from(seen);
}

function normalizeReply(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = sanitizeId(raw.id);
  if (!id) return null;
  const createdAtMs = Number(raw.createdAtMs) || Date.now();
  const updatedAtMs = Number(raw.updatedAtMs) || createdAtMs;
  const deleted = Boolean(raw.deleted);
  const upvotedBy = deleted ? [] : sanitizeVoterList(raw.upvotedBy);
  const parentReplyId = sanitizeId(raw.parentReplyId) || null;
  return {
    id,
    parentReplyId: parentReplyId && parentReplyId !== id ? parentReplyId : null,
    deleted,
    body: deleted ? "" : sanitizeString(raw.body, MAX_REPLY_BODY).trim(),
    code: deleted ? "" : sanitizeString(raw.code, MAX_CODE),
    codeLang: sanitizeLang(raw.codeLang),
    authorName: deleted
      ? "Deleted"
      : sanitizeString(raw.authorName, MAX_NAME).trim() || "Learner",
    authorUid: deleted ? "deleted" : sanitizeId(raw.authorUid, "guest"),
    authorLevel: deleted
      ? ""
      : sanitizeString(raw.authorLevel, MAX_LEVEL).trim() || "Guest",
    upvotes: deleted
      ? 0
      : upvotedBy.length > 0
        ? upvotedBy.length
        : Math.max(0, Number(raw.upvotes) || 0),
    upvotedBy,
    createdAtMs,
    updatedAtMs,
    editedAtMs: deleted
      ? null
      : raw.editedAtMs
        ? Number(raw.editedAtMs) || null
        : null,
  };
}

function normalizeThread(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = sanitizeId(raw.id);
  if (!id) return null;
  const createdAtMs = Number(raw.createdAtMs) || Date.now();
  const updatedAtMs = Number(raw.updatedAtMs) || createdAtMs;
  const upvotedBy = sanitizeVoterList(raw.upvotedBy);
  const rawReplies = Array.isArray(raw.replies)
    ? raw.replies
        .map(normalizeReply)
        .filter(Boolean)
        .slice(0, MAX_REPLIES_PER_THREAD)
    : [];
  const replyIdSet = new Set(rawReplies.map((r) => r.id));
  const replies = rawReplies.map((r) => ({
    ...r,
    parentReplyId:
      r.parentReplyId && replyIdSet.has(r.parentReplyId)
        ? r.parentReplyId
        : null,
  }));
  const acceptedReplyId =
    raw.acceptedReplyId &&
    replies.some((r) => r.id === raw.acceptedReplyId && !r.deleted)
      ? raw.acceptedReplyId
      : null;

  return {
    id,
    title: sanitizeString(raw.title, MAX_TITLE).trim(),
    body: sanitizeString(raw.body, MAX_BODY).trim(),
    code: sanitizeString(raw.code, MAX_CODE),
    codeLang: sanitizeLang(raw.codeLang),
    category: sanitizeCategory(raw.category),
    lectureId: sanitizeLectureId(raw.lectureId),
    chapterTimestamp: sanitizeTimestamp(raw.chapterTimestamp),
    tags: sanitizeTags(raw.tags),
    authorName: sanitizeString(raw.authorName, MAX_NAME).trim() || "Learner",
    authorUid: sanitizeId(raw.authorUid, "guest"),
    authorLevel: sanitizeString(raw.authorLevel, MAX_LEVEL).trim() || "Guest",
    pinned: Boolean(raw.pinned),
    solved: Boolean(raw.solved),
    acceptedReplyId,
    upvotes:
      upvotedBy.length > 0
        ? upvotedBy.length
        : Math.max(0, Number(raw.upvotes) || 0),
    upvotedBy,
    createdAtMs,
    updatedAtMs,
    editedAtMs: raw.editedAtMs ? Number(raw.editedAtMs) || null : null,
    replies,
  };
}

function normalizeDb(raw) {
  const avatars = {};
  if (raw?.avatars && typeof raw.avatars === "object") {
    for (const [uid, val] of Object.entries(raw.avatars)) {
      const safeUid = sanitizeId(uid);
      const safeAvatar = sanitizeAvatar(val);
      if (safeUid && safeAvatar) {
        avatars[safeUid] = safeAvatar;
      }
    }
  }
  const threads = Array.isArray(raw?.threads)
    ? raw.threads.map(normalizeThread).filter((t) => t && t.title)
    : STARTER_THREADS.map((t) => ({ ...t, replies: [] }));

  return {
    version: 1,
    updatedAtMs: Number(raw?.updatedAtMs) || Date.now(),
    avatars,
    threads,
  };
}

async function writeDbAtomic(db) {
  const dir = getDataDir();
  const dbPath = getDbPath();
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = `${dbPath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmpPath, dbPath);
}

async function readDbInternal() {
  const dbPath = getDbPath();
  try {
    const raw = await fs.readFile(dbPath, "utf8");
    const parsed = JSON.parse(raw);
    return normalizeDb(parsed);
  } catch (err) {
    if (err?.code === "ENOENT") {
      const initial = createInitialDb();
      await writeDbAtomic(initial);
      return initial;
    }
    throw err;
  }
}

function hydrateThread(thread, avatars) {
  return {
    ...thread,
    authorAvatar: avatars[thread.authorUid] || "",
    replies: (thread.replies || []).map((r) => ({
      ...r,
      authorAvatar: avatars[r.authorUid] || "",
    })),
  };
}

function computeStats(threads) {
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
    if (categories[t.category] !== undefined) {
      categories[t.category] += 1;
    }
  }

  return {
    total: threads.length,
    totalReplies,
    solvedCount,
    categories,
  };
}

function filterAndSortThreads(threads, { category, lectureId, q, sort } = {}) {
  const queryText = typeof q === "string" ? q.trim().toLowerCase() : "";
  const safeSort = ALLOWED_SORTS.includes(sort) ? sort : "latest";

  const filtered = threads.filter((t) => {
    if (category && category !== "all" && t.category !== category) return false;
    if (lectureId && lectureId !== "all" && t.lectureId !== lectureId) {
      return false;
    }
    if (!queryText) return true;
    return (
      (t.title || "").toLowerCase().includes(queryText) ||
      (t.body || "").toLowerCase().includes(queryText) ||
      (t.code || "").toLowerCase().includes(queryText) ||
      (t.authorName || "").toLowerCase().includes(queryText) ||
      (Array.isArray(t.tags) &&
        t.tags.some((tag) => tag.toLowerCase().includes(queryText)))
    );
  });

  return filtered.sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    if (safeSort === "votes") return (b.upvotes || 0) - (a.upvotes || 0);
    if (safeSort === "replies") {
      const aCount = (a.replies || []).filter((r) => !r.deleted).length;
      const bCount = (b.replies || []).filter((r) => !r.deleted).length;
      return bCount - aCount;
    }
    if (safeSort === "unanswered") {
      const aUn = (a.replies || []).filter((r) => !r.deleted).length === 0 ? 1 : 0;
      const bUn = (b.replies || []).filter((r) => !r.deleted).length === 0 ? 1 : 0;
      if (bUn !== aUn) return bUn - aUn;
    }
    return (b.createdAtMs || 0) - (a.createdAtMs || 0);
  });
}

function generateId(prefix) {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
}

function buildListResponse(allHydrated, rawThreads, params, storage) {
  const sorted = filterAndSortThreads(allHydrated, params);
  const totalFiltered = sorted.length;
  const stats = computeStats(rawThreads);

  const rawLimit = Number(params.limit);
  const rawOffset = Number(params.offset);
  const offset =
    Number.isFinite(rawOffset) && rawOffset > 0 ? Math.floor(rawOffset) : 0;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0
      ? Math.min(200, Math.floor(rawLimit))
      : sorted.length;

  const updatedAtMs = rawThreads.reduce(
    (max, t) => Math.max(max, Number(t.updatedAtMs) || 0),
    Date.now()
  );

  return {
    threads: sorted.slice(offset, offset + limit),
    total: totalFiltered,
    stats,
    updatedAtMs,
    storage,
  };
}

// --- Shared business logic mutators (used identically by Firestore & local store) ---

function buildNewThreadObject(payload) {
  const title = sanitizeString(payload.title, MAX_TITLE).trim();
  const body = sanitizeString(payload.body, MAX_BODY).trim();
  const code = sanitizeString(payload.code, MAX_CODE);

  if (title.length < 5) {
    throw new StoreError(
      "Please enter a clear title (at least 5 characters).",
      400
    );
  }
  if (!body && !code.trim()) {
    throw new StoreError(
      "Write a question, note, or paste a code snippet.",
      400
    );
  }

  const authorUid = sanitizeId(payload.authorUid, "guest");
  const authorName =
    sanitizeString(payload.authorName, MAX_NAME).trim() || "Learner";
  const authorLevel =
    sanitizeString(payload.authorLevel, MAX_LEVEL).trim() || "Guest";
  const authorAvatar = sanitizeAvatar(payload.authorAvatar);
  const now = Date.now();

  const thread = {
    id: generateId("disc"),
    title,
    body,
    code,
    codeLang: sanitizeLang(payload.codeLang),
    category: sanitizeCategory(payload.category),
    lectureId: sanitizeLectureId(payload.lectureId),
    chapterTimestamp: sanitizeTimestamp(payload.chapterTimestamp),
    tags: sanitizeTags(payload.tags),
    authorName,
    authorUid,
    authorLevel,
    pinned: false,
    solved: false,
    acceptedReplyId: null,
    upvotes: 1,
    upvotedBy: [authorUid],
    createdAtMs: now,
    updatedAtMs: now,
    editedAtMs: null,
    replies: [],
  };

  return { thread, authorAvatar, now };
}

function applyDiscussionPatch(thread, payload) {
  const action = sanitizeString(payload.action, 32);
  const actorId = sanitizeId(payload.actorId);
  if (!actorId) throw new StoreError("Missing actor identifier.", 400);
  const now = Date.now();

  if (action === "vote") {
    const list = Array.isArray(thread.upvotedBy) ? thread.upvotedBy : [];
    const hasVoted = list.includes(actorId);
    const upvotedBy = hasVoted
      ? list.filter((id) => id !== actorId)
      : [...list, actorId];
    thread.upvotedBy = upvotedBy;
    thread.upvotes = upvotedBy.length;
    thread.updatedAtMs = now;
  } else if (action === "toggleSolved") {
    if (thread.authorUid !== actorId) {
      throw new StoreError(
        "Only the discussion author can change solved status.",
        403
      );
    }
    thread.solved = !thread.solved;
    thread.updatedAtMs = now;
  } else if (action === "acceptReply") {
    if (thread.authorUid !== actorId) {
      throw new StoreError(
        "Only the discussion author can accept an answer.",
        403
      );
    }
    const replyId = sanitizeId(payload.replyId);
    if (
      !replyId ||
      !thread.replies.some((r) => r.id === replyId && !r.deleted)
    ) {
      throw new StoreError("Reply not found in this discussion.", 404);
    }
    const isSame = thread.acceptedReplyId === replyId;
    thread.acceptedReplyId = isSame ? null : replyId;
    thread.solved = !isSame;
    thread.updatedAtMs = now;
  } else if (action === "edit") {
    if (thread.authorUid !== actorId) {
      throw new StoreError(
        "Only the discussion author can edit this post.",
        403
      );
    }
    const nextTitle =
      payload.title !== undefined
        ? sanitizeString(payload.title, MAX_TITLE).trim()
        : thread.title;
    const nextBody =
      payload.body !== undefined
        ? sanitizeString(payload.body, MAX_BODY).trim()
        : thread.body;
    const nextCode =
      payload.code !== undefined
        ? sanitizeString(payload.code, MAX_CODE)
        : thread.code;

    if (nextTitle.length < 5) {
      throw new StoreError(
        "Please enter a clear title (at least 5 characters).",
        400
      );
    }
    if (!nextBody && !nextCode.trim()) {
      throw new StoreError(
        "Write a question, note, or paste a code snippet.",
        400
      );
    }

    thread.title = nextTitle;
    thread.body = nextBody;
    thread.code = nextCode;
    if (payload.codeLang !== undefined) {
      thread.codeLang = sanitizeLang(payload.codeLang);
    }
    if (payload.category !== undefined) {
      thread.category = sanitizeCategory(payload.category);
    }
    if (payload.lectureId !== undefined) {
      thread.lectureId = sanitizeLectureId(payload.lectureId);
    }
    if (payload.chapterTimestamp !== undefined) {
      thread.chapterTimestamp = sanitizeTimestamp(payload.chapterTimestamp);
    }
    if (payload.tags !== undefined) {
      thread.tags = sanitizeTags(payload.tags);
    }
    thread.editedAtMs = now;
    thread.updatedAtMs = now;
  } else {
    throw new StoreError("Unsupported discussion action.", 400);
  }

  return now;
}

function buildNewReplyObject(thread, payload) {
  const body = sanitizeString(payload.body, MAX_REPLY_BODY).trim();
  const code = sanitizeString(payload.code, MAX_CODE);
  if (!body && !code.trim()) {
    throw new StoreError("Write a reply or attach a code snippet.", 400);
  }
  if (thread.replies.length >= MAX_REPLIES_PER_THREAD) {
    throw new StoreError("Reply limit reached for this discussion.", 409);
  }

  const parentReplyId = payload.parentReplyId
    ? sanitizeId(payload.parentReplyId)
    : null;
  if (payload.parentReplyId && !parentReplyId) {
    throw new StoreError("Invalid parent reply ID.", 400);
  }
  if (parentReplyId) {
    const parent = thread.replies.find((r) => r.id === parentReplyId);
    if (!parent || parent.deleted) {
      throw new StoreError("Parent reply not found.", 404);
    }
  }

  const authorUid = sanitizeId(payload.authorUid, "guest");
  const authorName =
    sanitizeString(payload.authorName, MAX_NAME).trim() || "Learner";
  const authorLevel =
    sanitizeString(payload.authorLevel, MAX_LEVEL).trim() || "Guest";
  const authorAvatar = sanitizeAvatar(payload.authorAvatar);
  const now = Date.now();

  const reply = {
    id: generateId("rep"),
    parentReplyId,
    deleted: false,
    body,
    code,
    codeLang: sanitizeLang(payload.codeLang),
    authorName,
    authorUid,
    authorLevel,
    upvotes: 1,
    upvotedBy: [authorUid],
    createdAtMs: now,
    updatedAtMs: now,
    editedAtMs: null,
  };

  return { reply, authorAvatar, now };
}

function applyReplyPatch(thread, replyId, payload) {
  const action = sanitizeString(payload.action, 32);
  const actorId = sanitizeId(payload.actorId);
  if (!actorId) throw new StoreError("Missing actor identifier.", 400);

  const rIdx = thread.replies.findIndex((r) => r.id === replyId);
  if (rIdx === -1) throw new StoreError("Reply not found.", 404);
  const reply = thread.replies[rIdx];
  if (reply.deleted) {
    throw new StoreError("This reply has been deleted.", 400);
  }
  const now = Date.now();

  if (action === "vote") {
    const list = Array.isArray(reply.upvotedBy) ? reply.upvotedBy : [];
    const hasVoted = list.includes(actorId);
    const upvotedBy = hasVoted
      ? list.filter((id) => id !== actorId)
      : [...list, actorId];
    reply.upvotedBy = upvotedBy;
    reply.upvotes = upvotedBy.length;
    reply.updatedAtMs = now;
    thread.updatedAtMs = now;
  } else if (action === "edit") {
    if (reply.authorUid !== actorId) {
      throw new StoreError("Only the reply author can edit this reply.", 403);
    }
    const nextBody =
      payload.body !== undefined
        ? sanitizeString(payload.body, MAX_REPLY_BODY).trim()
        : reply.body;
    const nextCode =
      payload.code !== undefined
        ? sanitizeString(payload.code, MAX_CODE)
        : reply.code;
    if (!nextBody && !nextCode.trim()) {
      throw new StoreError("Reply cannot be empty.", 400);
    }
    reply.body = nextBody;
    reply.code = nextCode;
    if (payload.codeLang !== undefined) {
      reply.codeLang = sanitizeLang(payload.codeLang);
    }
    reply.editedAtMs = now;
    reply.updatedAtMs = now;
    thread.updatedAtMs = now;
  } else {
    throw new StoreError("Unsupported reply action.", 400);
  }

  thread.replies[rIdx] = reply;
  return now;
}

function applyReplyDelete(thread, replyId, actorIdRaw) {
  const actorId = sanitizeId(actorIdRaw);
  if (!actorId) throw new StoreError("Missing actor identifier.", 400);

  const rIdx = thread.replies.findIndex((r) => r.id === replyId);
  if (rIdx === -1) throw new StoreError("Reply not found.", 404);
  const reply = thread.replies[rIdx];
  if (reply.deleted) {
    throw new StoreError("This reply is already deleted.", 400);
  }
  if (reply.authorUid !== actorId && thread.authorUid !== actorId) {
    throw new StoreError("Only the reply author can delete this reply.", 403);
  }

  const now = Date.now();
  const hasChildren = thread.replies.some((r) => r.parentReplyId === replyId);
  if (hasChildren) {
    thread.replies[rIdx] = {
      ...reply,
      deleted: true,
      body: "",
      code: "",
      authorName: "Deleted",
      authorUid: "deleted",
      authorLevel: "",
      upvotes: 0,
      upvotedBy: [],
      editedAtMs: null,
      updatedAtMs: now,
    };
  } else {
    thread.replies.splice(rIdx, 1);
    let parentId = reply.parentReplyId;
    while (parentId) {
      const pIdx = thread.replies.findIndex((r) => r.id === parentId);
      if (pIdx === -1) break;
      const parent = thread.replies[pIdx];
      const stillHasChildren = thread.replies.some(
        (r) => r.parentReplyId === parentId
      );
      if (parent.deleted && !stillHasChildren) {
        thread.replies.splice(pIdx, 1);
        parentId = parent.parentReplyId;
      } else {
        break;
      }
    }
  }

  if (thread.acceptedReplyId === replyId) {
    thread.acceptedReplyId = null;
    thread.solved = false;
  }
  thread.updatedAtMs = now;
  return now;
}

// --- Firestore helpers ---

async function fsReadAll(idToken) {
  const [rawThreads, rawAvatars] = await Promise.all([
    firestoreListCollection("discussions", { idToken }),
    firestoreListCollection("discussion_avatars", { idToken }).catch(() => []),
  ]);

  let threads = rawThreads
    .map(normalizeThread)
    .filter((t) => t && t.title);

  // Auto-seed starter pinned threads once on an empty Firestore collection
  if (threads.length === 0) {
    const seeded = [];
    for (const starter of STARTER_THREADS) {
      const clean = normalizeThread({ ...starter, replies: [] });
      await firestoreSetDoc(`discussions/${clean.id}`, clean, { idToken });
      seeded.push(clean);
    }
    threads = seeded;
  }

  const avatars = {};
  for (const doc of rawAvatars) {
    const uid = sanitizeId(doc?.id);
    const avatar = sanitizeAvatar(doc?.avatar);
    if (uid && avatar) avatars[uid] = avatar;
  }

  return { threads, avatars };
}

async function fsReadAvatars(idToken) {
  try {
    const rawAvatars = await firestoreListCollection("discussion_avatars", {
      idToken,
    });
    const avatars = {};
    for (const doc of rawAvatars) {
      const uid = sanitizeId(doc?.id);
      const avatar = sanitizeAvatar(doc?.avatar);
      if (uid && avatar) avatars[uid] = avatar;
    }
    return avatars;
  } catch {
    return {};
  }
}

async function fsReadThread(threadId, idToken) {
  const raw = await firestoreGetDoc(`discussions/${threadId}`, { idToken });
  if (!raw) return null;
  const thread = normalizeThread(raw);
  return thread && thread.title ? thread : null;
}

async function fsWriteAvatar(uid, avatar, idToken) {
  if (!uid || !avatar) return;
  try {
    await firestoreSetDoc(
      `discussion_avatars/${uid}`,
      { avatar, updatedAtMs: Date.now() },
      { idToken }
    );
  } catch {
    // Non-critical — thread save still succeeds
  }
}

function shouldAttemptFirestore() {
  const cfg = getFirebaseServerConfig();
  return (
    cfg.configured &&
    !isFirestoreDisabledByEnv() &&
    !isFirestoreTemporarilySkipped()
  );
}

async function withFirestoreOrLocal(fsFn, localFn) {
  if (shouldAttemptFirestore()) {
    try {
      const res = await fsFn();
      markFirestoreHealthy();
      return res;
    } catch (err) {
      if (err instanceof StoreError) throw err;
      if (err instanceof FirestoreRestError || err?.name === "AbortError") {
        markFirestoreUnavailable(err);
        return localFn();
      }
      throw err;
    }
  }
  return localFn();
}

export function getDiscussionsBackendStatus() {
  const cfg = getFirebaseServerConfig();
  return {
    firebaseConfigured: cfg.configured,
    projectId: cfg.projectId || null,
    forcedLocal: isFirestoreDisabledByEnv(),
    firestoreTemporarilySkipped: isFirestoreTemporarilySkipped(),
    lastFirestoreError: getLastFirestoreError() || null,
    activeBackend: shouldAttemptFirestore() ? "firestore" : "local",
  };
}

// --- Public store API (Firestore first, local atomic JSON fallback) ---

export async function listDiscussions(params = {}, options = {}) {
  const idToken = options.idToken || "";
  return withFirestoreOrLocal(
    async () => {
      const { threads, avatars } = await fsReadAll(idToken);
      const allHydrated = threads.map((t) => hydrateThread(t, avatars));
      return buildListResponse(allHydrated, threads, params, "firestore");
    },
    async () => {
      const db = await withLock(readDbInternal);
      const allHydrated = db.threads.map((t) => hydrateThread(t, db.avatars));
      return buildListResponse(allHydrated, db.threads, params, "local");
    }
  );
}

export async function getDiscussionById(threadId, options = {}) {
  const safeId = sanitizeId(threadId);
  if (!safeId) throw new StoreError("Invalid discussion ID.", 400);
  const idToken = options.idToken || "";

  return withFirestoreOrLocal(
    async () => {
      const { threads, avatars } = await fsReadAll(idToken);
      const found = threads.find((t) => t.id === safeId);
      if (!found) throw new StoreError("Discussion not found.", 404);
      return {
        thread: hydrateThread(found, avatars),
        stats: computeStats(threads),
        storage: "firestore",
      };
    },
    async () => {
      const db = await withLock(readDbInternal);
      const found = db.threads.find((t) => t.id === safeId);
      if (!found) throw new StoreError("Discussion not found.", 404);
      return {
        thread: hydrateThread(found, db.avatars),
        stats: computeStats(db.threads),
        storage: "local",
      };
    }
  );
}

export async function createDiscussion(payload = {}, options = {}) {
  const { thread, authorAvatar, now } = buildNewThreadObject(payload);
  const idToken = options.idToken || "";

  return withFirestoreOrLocal(
    async () => {
      await firestoreSetDoc(`discussions/${thread.id}`, thread, { idToken });
      await fsWriteAvatar(thread.authorUid, authorAvatar, idToken);
      const { threads, avatars } = await fsReadAll(idToken);
      if (authorAvatar) avatars[thread.authorUid] = authorAvatar;
      return {
        thread: hydrateThread(thread, avatars),
        stats: computeStats(threads),
        storage: "firestore",
      };
    },
    async () =>
      withLock(async () => {
        const db = await readDbInternal();
        if (db.threads.length >= MAX_THREADS) {
          throw new StoreError(
            "Discussion archive limit reached. Please contact the host.",
            409
          );
        }
        if (authorAvatar) db.avatars[thread.authorUid] = authorAvatar;
        db.threads.unshift(thread);
        db.updatedAtMs = now;
        await writeDbAtomic(db);
        return {
          thread: hydrateThread(thread, db.avatars),
          stats: computeStats(db.threads),
          storage: "local",
        };
      })
  );
}

export async function updateDiscussion(threadId, payload = {}, options = {}) {
  const safeId = sanitizeId(threadId);
  if (!safeId) throw new StoreError("Invalid discussion ID.", 400);
  const idToken = options.idToken || "";

  return withFirestoreOrLocal(
    async () => {
      const thread = await fsReadThread(safeId, idToken);
      if (!thread) throw new StoreError("Discussion not found.", 404);
      applyDiscussionPatch(thread, payload);
      await firestoreSetDoc(`discussions/${safeId}`, thread, { idToken });
      const { threads, avatars } = await fsReadAll(idToken);
      return {
        thread: hydrateThread(thread, avatars),
        stats: computeStats(threads),
        storage: "firestore",
      };
    },
    async () =>
      withLock(async () => {
        const db = await readDbInternal();
        const idx = db.threads.findIndex((t) => t.id === safeId);
        if (idx === -1) throw new StoreError("Discussion not found.", 404);
        const thread = db.threads[idx];
        const now = applyDiscussionPatch(thread, payload);
        db.threads[idx] = thread;
        db.updatedAtMs = now;
        await writeDbAtomic(db);
        return {
          thread: hydrateThread(thread, db.avatars),
          stats: computeStats(db.threads),
          storage: "local",
        };
      })
  );
}

export async function deleteDiscussion(threadId, actorIdRaw, options = {}) {
  const safeId = sanitizeId(threadId);
  if (!safeId) throw new StoreError("Invalid discussion ID.", 400);
  const actorId = sanitizeId(actorIdRaw);
  if (!actorId) throw new StoreError("Missing actor identifier.", 400);
  const idToken = options.idToken || "";

  return withFirestoreOrLocal(
    async () => {
      const thread = await fsReadThread(safeId, idToken);
      if (!thread) throw new StoreError("Discussion not found.", 404);
      if (thread.pinned) {
        throw new StoreError(
          "Pinned starter discussions cannot be deleted.",
          403
        );
      }
      if (thread.authorUid !== actorId) {
        throw new StoreError(
          "Only the discussion author can delete this post.",
          403
        );
      }
      await firestoreDeleteDoc(`discussions/${safeId}`, { idToken });
      const { threads } = await fsReadAll(idToken);
      return {
        deletedId: safeId,
        stats: computeStats(threads),
        storage: "firestore",
      };
    },
    async () =>
      withLock(async () => {
        const db = await readDbInternal();
        const idx = db.threads.findIndex((t) => t.id === safeId);
        if (idx === -1) throw new StoreError("Discussion not found.", 404);
        const thread = db.threads[idx];
        if (thread.pinned) {
          throw new StoreError(
            "Pinned starter discussions cannot be deleted.",
            403
          );
        }
        if (thread.authorUid !== actorId) {
          throw new StoreError(
            "Only the discussion author can delete this post.",
            403
          );
        }
        db.threads.splice(idx, 1);
        db.updatedAtMs = Date.now();
        await writeDbAtomic(db);
        return {
          deletedId: safeId,
          stats: computeStats(db.threads),
          storage: "local",
        };
      })
  );
}

export async function addReply(threadId, payload = {}, options = {}) {
  const safeId = sanitizeId(threadId);
  if (!safeId) throw new StoreError("Invalid discussion ID.", 400);
  const idToken = options.idToken || "";

  return withFirestoreOrLocal(
    async () => {
      const thread = await fsReadThread(safeId, idToken);
      if (!thread) throw new StoreError("Discussion not found.", 404);
      const { reply, authorAvatar, now } = buildNewReplyObject(thread, payload);
      thread.replies.push(reply);
      thread.updatedAtMs = now;
      await firestoreSetDoc(`discussions/${safeId}`, thread, { idToken });
      await fsWriteAvatar(reply.authorUid, authorAvatar, idToken);
      const { threads, avatars } = await fsReadAll(idToken);
      if (authorAvatar) avatars[reply.authorUid] = authorAvatar;
      const hydrated = hydrateThread(thread, avatars);
      return {
        thread: hydrated,
        reply: hydrated.replies.find((r) => r.id === reply.id),
        stats: computeStats(threads),
        storage: "firestore",
      };
    },
    async () =>
      withLock(async () => {
        const db = await readDbInternal();
        const idx = db.threads.findIndex((t) => t.id === safeId);
        if (idx === -1) throw new StoreError("Discussion not found.", 404);
        const thread = db.threads[idx];
        const { reply, authorAvatar, now } = buildNewReplyObject(
          thread,
          payload
        );
        if (authorAvatar) db.avatars[reply.authorUid] = authorAvatar;
        thread.replies.push(reply);
        thread.updatedAtMs = now;
        db.threads[idx] = thread;
        db.updatedAtMs = now;
        await writeDbAtomic(db);
        const hydrated = hydrateThread(thread, db.avatars);
        return {
          thread: hydrated,
          reply: hydrated.replies.find((r) => r.id === reply.id),
          stats: computeStats(db.threads),
          storage: "local",
        };
      })
  );
}

export async function updateReply(
  threadId,
  replyId,
  payload = {},
  options = {}
) {
  const safeThreadId = sanitizeId(threadId);
  const safeReplyId = sanitizeId(replyId);
  if (!safeThreadId || !safeReplyId) {
    throw new StoreError("Invalid discussion or reply ID.", 400);
  }
  const idToken = options.idToken || "";

  return withFirestoreOrLocal(
    async () => {
      const thread = await fsReadThread(safeThreadId, idToken);
      if (!thread) throw new StoreError("Discussion not found.", 404);
      applyReplyPatch(thread, safeReplyId, payload);
      await firestoreSetDoc(`discussions/${safeThreadId}`, thread, { idToken });
      const { threads, avatars } = await fsReadAll(idToken);
      const hydrated = hydrateThread(thread, avatars);
      return {
        thread: hydrated,
        reply: hydrated.replies.find((r) => r.id === safeReplyId),
        stats: computeStats(threads),
        storage: "firestore",
      };
    },
    async () =>
      withLock(async () => {
        const db = await readDbInternal();
        const tIdx = db.threads.findIndex((t) => t.id === safeThreadId);
        if (tIdx === -1) throw new StoreError("Discussion not found.", 404);
        const thread = db.threads[tIdx];
        const now = applyReplyPatch(thread, safeReplyId, payload);
        db.threads[tIdx] = thread;
        db.updatedAtMs = now;
        await writeDbAtomic(db);
        const hydrated = hydrateThread(thread, db.avatars);
        return {
          thread: hydrated,
          reply: hydrated.replies.find((r) => r.id === safeReplyId),
          stats: computeStats(db.threads),
          storage: "local",
        };
      })
  );
}

export async function deleteReply(
  threadId,
  replyId,
  actorIdRaw,
  options = {}
) {
  const safeThreadId = sanitizeId(threadId);
  const safeReplyId = sanitizeId(replyId);
  if (!safeThreadId || !safeReplyId) {
    throw new StoreError("Invalid discussion or reply ID.", 400);
  }
  const idToken = options.idToken || "";

  return withFirestoreOrLocal(
    async () => {
      const thread = await fsReadThread(safeThreadId, idToken);
      if (!thread) throw new StoreError("Discussion not found.", 404);
      applyReplyDelete(thread, safeReplyId, actorIdRaw);
      await firestoreSetDoc(`discussions/${safeThreadId}`, thread, { idToken });
      const { threads, avatars } = await fsReadAll(idToken);
      return {
        thread: hydrateThread(thread, avatars),
        deletedReplyId: safeReplyId,
        stats: computeStats(threads),
        storage: "firestore",
      };
    },
    async () =>
      withLock(async () => {
        const db = await readDbInternal();
        const tIdx = db.threads.findIndex((t) => t.id === safeThreadId);
        if (tIdx === -1) throw new StoreError("Discussion not found.", 404);
        const thread = db.threads[tIdx];
        const now = applyReplyDelete(thread, safeReplyId, actorIdRaw);
        db.threads[tIdx] = thread;
        db.updatedAtMs = now;
        await writeDbAtomic(db);
        return {
          thread: hydrateThread(thread, db.avatars),
          deletedReplyId: safeReplyId,
          stats: computeStats(db.threads),
          storage: "local",
        };
      })
  );
}

export async function exportDiscussionsSnapshot(options = {}) {
  const idToken = options.idToken || "";
  return withFirestoreOrLocal(
    async () => {
      const { threads, avatars } = await fsReadAll(idToken);
      return {
        version: 1,
        storage: "firestore",
        exportedAt: new Date().toISOString(),
        stats: computeStats(threads),
        threads: threads.map((t) => hydrateThread(t, avatars)),
      };
    },
    async () => {
      const db = await withLock(readDbInternal);
      return {
        version: db.version,
        storage: "local",
        exportedAt: new Date().toISOString(),
        stats: computeStats(db.threads),
        threads: db.threads.map((t) => hydrateThread(t, db.avatars)),
      };
    }
  );
}

export async function importLegacyDiscussions(rawThreads = [], options = {}) {
  if (!Array.isArray(rawThreads) || rawThreads.length === 0) {
    const cur = await listDiscussions({}, options);
    return { imported: 0, skipped: 0, stats: cur.stats, storage: cur.storage };
  }
  const idToken = options.idToken || "";

  return withFirestoreOrLocal(
    async () => {
      const { threads } = await fsReadAll(idToken);
      const byId = new Map(threads.map((t) => [t.id, t]));
      const avatars = await fsReadAvatars(idToken);
      let imported = 0;
      let skipped = 0;

      for (const raw of rawThreads.slice(0, 100)) {
        if (!raw || typeof raw !== "object") {
          skipped += 1;
          continue;
        }
        const id = sanitizeId(raw.id);
        if (!id) {
          skipped += 1;
          continue;
        }

        if (byId.has(id)) {
          const target = byId.get(id);
          if (Array.isArray(raw.replies)) {
            const replyIds = new Set(target.replies.map((r) => r.id));
            let changed = false;
            for (const rawR of raw.replies) {
              const cleanR = normalizeReply(rawR);
              if (cleanR && !replyIds.has(cleanR.id)) {
                const avatar = sanitizeAvatar(rawR?.authorAvatar);
                if (avatar) {
                  await fsWriteAvatar(cleanR.authorUid, avatar, idToken);
                  avatars[cleanR.authorUid] = avatar;
                }
                target.replies.push(cleanR);
                replyIds.add(cleanR.id);
                changed = true;
              }
            }
            if (changed) {
              target.updatedAtMs = Date.now();
              await firestoreSetDoc(`discussions/${id}`, target, { idToken });
              imported += 1;
            } else {
              skipped += 1;
            }
          } else {
            skipped += 1;
          }
          continue;
        }

        const cleanThread = normalizeThread(raw);
        if (
          !cleanThread ||
          !cleanThread.title ||
          (!cleanThread.body && !cleanThread.code.trim())
        ) {
          skipped += 1;
          continue;
        }
        cleanThread.pinned = false;
        const tAvatar = sanitizeAvatar(raw.authorAvatar);
        if (tAvatar) {
          await fsWriteAvatar(cleanThread.authorUid, tAvatar, idToken);
        }
        await firestoreSetDoc(`discussions/${cleanThread.id}`, cleanThread, {
          idToken,
        });
        byId.set(cleanThread.id, cleanThread);
        imported += 1;
      }

      const finalList = Array.from(byId.values());
      return {
        imported,
        skipped,
        stats: computeStats(finalList),
        storage: "firestore",
      };
    },
    async () =>
      withLock(async () => {
        const db = await readDbInternal();
        const existingIds = new Set(db.threads.map((t) => t.id));
        let imported = 0;
        let skipped = 0;

        for (const raw of rawThreads.slice(0, 100)) {
          if (!raw || typeof raw !== "object") {
            skipped += 1;
            continue;
          }
          const id = sanitizeId(raw.id);
          if (!id) {
            skipped += 1;
            continue;
          }

          if (existingIds.has(id)) {
            const target = db.threads.find((t) => t.id === id);
            if (target && Array.isArray(raw.replies)) {
              const replyIds = new Set(target.replies.map((r) => r.id));
              let changed = false;
              for (const rawR of raw.replies) {
                const cleanR = normalizeReply(rawR);
                if (cleanR && !replyIds.has(cleanR.id)) {
                  const avatar = sanitizeAvatar(rawR?.authorAvatar);
                  if (avatar) db.avatars[cleanR.authorUid] = avatar;
                  target.replies.push(cleanR);
                  replyIds.add(cleanR.id);
                  changed = true;
                }
              }
              if (changed) {
                target.updatedAtMs = Date.now();
                imported += 1;
              } else {
                skipped += 1;
              }
            } else {
              skipped += 1;
            }
            continue;
          }

          const cleanThread = normalizeThread(raw);
          if (
            !cleanThread ||
            !cleanThread.title ||
            (!cleanThread.body && !cleanThread.code.trim())
          ) {
            skipped += 1;
            continue;
          }
          cleanThread.pinned = false;
          const tAvatar = sanitizeAvatar(raw.authorAvatar);
          if (tAvatar) db.avatars[cleanThread.authorUid] = tAvatar;
          if (Array.isArray(raw.replies)) {
            for (const rawR of raw.replies) {
              const rUid = sanitizeId(rawR?.authorUid);
              const rAvatar = sanitizeAvatar(rawR?.authorAvatar);
              if (rUid && rAvatar) db.avatars[rUid] = rAvatar;
            }
          }
          if (db.threads.length < MAX_THREADS) {
            db.threads.push(cleanThread);
            existingIds.add(cleanThread.id);
            imported += 1;
          } else {
            skipped += 1;
          }
        }

        if (imported > 0) {
          db.updatedAtMs = Date.now();
          await writeDbAtomic(db);
        }

        return {
          imported,
          skipped,
          stats: computeStats(db.threads),
          storage: "local",
        };
      })
  );
}
