export const CHAPTERS_KEY = "lochan_notebook_progress_v1";
export const BEST_SCORES_KEY = "lochan_exam_best_scores_v1";
export const ATTEMPTS_KEY = "lochan_exam_attempts_v1";
export const PROFILE_KEY = "lochan_learner_profile_v1";
export const SYNC_EVENT = "lochan:progress-changed";
const MAX_ATTEMPTS = 50;
const MAX_PHOTO_DATA_LEN = 220000; // ~165 KB JPEG data URL guard for localStorage & Firestore

function sanitizeSocialUrl(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim().slice(0, 240);
  if (!trimmed) return "";
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "";
    }
    return parsed.href;
  } catch {
    return "";
  }
}

function sanitizeAvatarUrl(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim().slice(0, 500);
  if (!trimmed) return "";
  if (trimmed.startsWith("/api/avatar/")) return trimmed;
  if (trimmed.startsWith("https://")) return trimmed;
  return "";
}

export function emptyLearnerProfile() {
  return {
    displayName: "",
    headline: "",
    email: "",
    linkedin: "",
    x: "",
    github: "",
    youtube: "",
    photoDataUrl: "",
    avatarUrl: "",
    promoConsent: false,
    imageConsent: false,
    consentAt: null,
    updatedAt: null,
  };
}

export function normalizeLearnerProfile(raw) {
  if (!raw || typeof raw !== "object") return emptyLearnerProfile();
  const str = (v, max) =>
    typeof v === "string" ? v.slice(0, max) : "";
  const rawPhoto = typeof raw.photoDataUrl === "string" ? raw.photoDataUrl : "";
  const safePhoto =
    rawPhoto.startsWith("data:image/") && rawPhoto.length <= MAX_PHOTO_DATA_LEN
      ? rawPhoto
      : "";

  return {
    displayName: str(raw.displayName, 60),
    headline: str(raw.headline, 120),
    email: str(raw.email, 120),
    linkedin: sanitizeSocialUrl(raw.linkedin),
    x: sanitizeSocialUrl(raw.x),
    github: sanitizeSocialUrl(raw.github),
    youtube: sanitizeSocialUrl(raw.youtube),
    photoDataUrl: safePhoto,
    avatarUrl: sanitizeAvatarUrl(raw.avatarUrl),
    promoConsent: Boolean(raw.promoConsent),
    imageConsent: Boolean(raw.imageConsent),
    consentAt: typeof raw.consentAt === "string" ? raw.consentAt : null,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
  };
}

export function emptyProgress() {
  return {
    checkedChapters: [],
    bestScores: {},
    attempts: [],
    profile: emptyLearnerProfile(),
  };
}

export function normalizeProgress(raw) {
  const checkedChapters = Array.isArray(raw?.checkedChapters)
    ? Array.from(new Set(raw.checkedChapters.filter((v) => typeof v === "string")))
    : [];

  const bestScores = {};
  if (raw?.bestScores && typeof raw.bestScores === "object") {
    for (const [slug, val] of Object.entries(raw.bestScores)) {
      const n = Number(val);
      if (Number.isFinite(n)) {
        bestScores[slug] = Math.max(0, Math.min(100, Math.round(n)));
      }
    }
  }

  const attempts = Array.isArray(raw?.attempts)
    ? raw.attempts
        .filter((a) => a && typeof a.id === "string" && typeof a.examSlug === "string")
        .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
        .slice(0, MAX_ATTEMPTS)
    : [];

  const profile = normalizeLearnerProfile(raw?.profile);

  return { checkedChapters, bestScores, attempts, profile };
}

export function readLocalProgress() {
  if (typeof window === "undefined") return emptyProgress();
  try {
    const chRaw = window.localStorage.getItem(CHAPTERS_KEY);
    const scRaw = window.localStorage.getItem(BEST_SCORES_KEY);
    const atRaw = window.localStorage.getItem(ATTEMPTS_KEY);
    const prRaw = window.localStorage.getItem(PROFILE_KEY);
    return normalizeProgress({
      checkedChapters: chRaw ? JSON.parse(chRaw) : [],
      bestScores: scRaw ? JSON.parse(scRaw) : {},
      attempts: atRaw ? JSON.parse(atRaw) : [],
      profile: prRaw ? JSON.parse(prRaw) : emptyLearnerProfile(),
    });
  } catch {
    return emptyProgress();
  }
}

let lastWrittenChapters = "";
let lastWrittenScores = "";
let lastWrittenAttempts = "";
let lastWrittenProfile = "";

export function writeLocalProgress(progress) {
  if (typeof window === "undefined") return;
  const clean = normalizeProgress(progress);
  try {
    const ch = JSON.stringify(clean.checkedChapters);
    if (ch !== lastWrittenChapters) {
      window.localStorage.setItem(CHAPTERS_KEY, ch);
      lastWrittenChapters = ch;
    }
    const sc = JSON.stringify(clean.bestScores);
    if (sc !== lastWrittenScores) {
      window.localStorage.setItem(BEST_SCORES_KEY, sc);
      lastWrittenScores = sc;
    }
    const at = JSON.stringify(clean.attempts);
    if (at !== lastWrittenAttempts) {
      window.localStorage.setItem(ATTEMPTS_KEY, at);
      lastWrittenAttempts = at;
    }
    const pr = JSON.stringify(clean.profile);
    if (pr !== lastWrittenProfile) {
      window.localStorage.setItem(PROFILE_KEY, pr);
      lastWrittenProfile = pr;
    }
    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: clean }));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

/**
 * Union merge so neither browser nor cloud progress is ever overwritten or lost.
 */
export function mergeProgress(localRaw, cloudRaw) {
  const local = normalizeProgress(localRaw);
  const cloud = normalizeProgress(cloudRaw);

  const checkedChapters = Array.from(
    new Set([...local.checkedChapters, ...cloud.checkedChapters])
  );

  const bestScores = { ...cloud.bestScores };
  for (const [slug, score] of Object.entries(local.bestScores)) {
    const prev = bestScores[slug];
    if (prev === undefined || score > prev) {
      bestScores[slug] = score;
    }
  }

  const byId = new Map();
  for (const a of [...cloud.attempts, ...local.attempts]) {
    byId.set(a.id, a);
  }
  const attempts = Array.from(byId.values())
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
    .slice(0, MAX_ATTEMPTS);

  const localTs = local.profile.updatedAt || "";
  const cloudTs = cloud.profile.updatedAt || "";
  const profile =
    localTs >= cloudTs
      ? {
          ...cloud.profile,
          ...local.profile,
          photoDataUrl: local.profile.photoDataUrl || cloud.profile.photoDataUrl,
        }
      : {
          ...local.profile,
          ...cloud.profile,
          photoDataUrl: cloud.profile.photoDataUrl || local.profile.photoDataUrl,
        };

  return { checkedChapters, bestScores, attempts, profile };
}

export function serializeProgress(progress) {
  return JSON.stringify(
    {
      version: 2,
      exportedAt: new Date().toISOString(),
      ...normalizeProgress(progress),
    },
    null,
    2
  );
}

export function parseImportedProgress(text) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Invalid backup file format.");
  }
  return normalizeProgress(parsed);
}
