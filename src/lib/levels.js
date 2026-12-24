import rawVideos from "../data/videos.json";
import rawExams from "../data/exams.json";
import { SITE_URL } from "./siteConfig";

export const TOTAL_CHAPTERS = rawVideos.reduce(
  (sum, v) => sum + (v.chapters?.length || 0),
  0
);
export const TOTAL_EXAMS = rawExams.exams.length;

// Weighted institutional mastery score: 40% syllabus modules + 60% exam performance
export const SYLLABUS_WEIGHT = 40;
export const EXAM_WEIGHT = 60;

export const LEVELS = [
  {
    id: "matriculated",
    name: "Explorer",
    tag: "Starter",
    code: "LEVEL 1",
    minScore: 0,
    summary: "Started the First-Principles Machine Learning & Deep Learning curriculum.",
    sealColor: "#64748b",
    nameColor: "#475569",
    accentBorder: "border-slate-300",
    accentText: "text-slate-700",
    pillClass: "bg-slate-100 text-slate-700 border-slate-300",
    barClass: "bg-slate-600",
  },
  {
    id: "foundations",
    name: "Builder",
    tag: "Foundations",
    code: "LEVEL 2",
    minScore: 15,
    summary: "Building core math derivations and Python implementations from scratch.",
    sealColor: "#1e3a5f",
    nameColor: "#1d4ed8",
    accentBorder: "border-slate-400",
    accentText: "text-slate-800",
    pillClass: "bg-slate-100 text-slate-900 border-slate-300",
    barClass: "bg-[#1e3a5f]",
  },
  {
    id: "core",
    name: "Practitioner",
    tag: "Core ML",
    code: "LEVEL 3",
    minScore: 35,
    summary: "Solid command of classical ML, optimization theory, and model evaluation.",
    sealColor: "#0f4c5c",
    nameColor: "#0f766e",
    accentBorder: "border-slate-400",
    accentText: "text-[#0f4c5c]",
    pillClass: "bg-teal-50/70 text-[#0f4c5c] border-teal-200",
    barClass: "bg-[#0f4c5c]",
  },
  {
    id: "advanced",
    name: "Specialist",
    tag: "Deep Learning",
    code: "LEVEL 4",
    minScore: 65,
    summary: "Strong mastery of neural networks, backpropagation, PyTorch, and applied ML systems.",
    sealColor: "#1e293b",
    nameColor: "#6d28d9",
    accentBorder: "border-slate-500",
    accentText: "text-slate-900",
    pillClass: "bg-slate-900 text-white border-slate-900",
    barClass: "bg-slate-900",
  },
  {
    id: "distinction",
    name: "Master",
    tag: "Distinction",
    code: "LEVEL 5",
    minScore: 88,
    summary: "Completed the First-Principles ML & Deep Learning curriculum with top mastery.",
    sealColor: "#8a6a1f",
    nameColor: "#b45309",
    accentBorder: "border-amber-700/50",
    accentText: "text-[#715516]",
    pillClass: "bg-amber-50 text-[#715516] border-amber-400/70",
    barClass: "bg-[#8a6a1f]",
  },
];

export const VIDEO_IDS = {
  classification: "wRuelk58hdU",
  linear: "D8Exwj1_yEQ",
  rag: "aenpTk8blIs",
};

/**
 * Resolves a profile name color from a level object, level id, or display label (e.g. "Builder", "HOST").
 */
export function getLevelNameColor(levelOrLabel) {
  if (!levelOrLabel) return "#475569";
  if (typeof levelOrLabel === "object" && levelOrLabel.nameColor) {
    return levelOrLabel.nameColor;
  }
  const key = String(levelOrLabel).trim().toLowerCase();
  if (key === "host") return "#be123c";
  if (key === "guest") return "#475569";
  const matched = LEVELS.find(
    (l) =>
      l.id.toLowerCase() === key ||
      l.name.toLowerCase() === key ||
      l.code.toLowerCase() === key
  );
  return matched?.nameColor || "#475569";
}

const VIDEO_CHAPTER_COUNTS = rawVideos.reduce((acc, v) => {
  acc[v.youtubeId] = v.chapters?.length || 0;
  return acc;
}, {});

function pct(current, target) {
  if (!target || target <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((current / target) * 100)));
}

export const ACHIEVEMENTS = [
  {
    id: "initiation",
    title: "First Step",
    category: "Momentum",
    rarity: "Common",
    criterion: "Complete your first chapter",
    ctaHref: "/#playlists",
    ctaLabel: "Start chapter 1 →",
    check: (s) => s.chaptersDone >= 1,
    getProgress: (s) => ({
      current: Math.min(1, s.chaptersDone),
      target: 1,
      label: `${Math.min(1, s.chaptersDone)} / 1 chapter`,
    }),
  },
  {
    id: "foundational-rigor",
    title: "Building Momentum",
    category: "Momentum",
    rarity: "Common",
    criterion: "Complete 10 chapters",
    ctaHref: "/#playlists",
    ctaLabel: "Continue lessons →",
    check: (s) => s.chaptersDone >= 10,
    getProgress: (s) => ({
      current: Math.min(10, s.chaptersDone),
      target: 10,
      label: `${Math.min(10, s.chaptersDone)} / 10 chapters`,
    }),
  },
  {
    id: "linear-master",
    title: "Gradient Master",
    category: "Track",
    rarity: "Rare",
    criterion: `Finish all ${VIDEO_CHAPTER_COUNTS[VIDEO_IDS.linear] || 18} chapters of Linear Regression & GD`,
    ctaHref: "/#playlists",
    ctaLabel: "Continue Linear track →",
    check: (s) => {
      const target = s.videoTotals[VIDEO_IDS.linear] || 0;
      return target > 0 && (s.videoDone[VIDEO_IDS.linear] || 0) >= target;
    },
    getProgress: (s) => {
      const target = s.videoTotals[VIDEO_IDS.linear] || 18;
      const current = Math.min(target, s.videoDone[VIDEO_IDS.linear] || 0);
      return { current, target, label: `${current} / ${target} chapters` };
    },
  },
  {
    id: "rag-builder",
    title: "RAG Builder",
    category: "Track",
    rarity: "Rare",
    criterion: `Finish all ${VIDEO_CHAPTER_COUNTS[VIDEO_IDS.rag] || 18} chapters of RAG: Zero to Hero`,
    ctaHref: "/#playlists",
    ctaLabel: "Continue RAG track →",
    check: (s) => {
      const target = s.videoTotals[VIDEO_IDS.rag] || 0;
      return target > 0 && (s.videoDone[VIDEO_IDS.rag] || 0) >= target;
    },
    getProgress: (s) => {
      const target = s.videoTotals[VIDEO_IDS.rag] || 18;
      const current = Math.min(target, s.videoDone[VIDEO_IDS.rag] || 0);
      return { current, target, label: `${current} / ${target} chapters` };
    },
  },
  {
    id: "backprop-architect",
    title: "Backprop Architect",
    category: "Track",
    rarity: "Epic",
    criterion: `Finish all ${VIDEO_CHAPTER_COUNTS[VIDEO_IDS.classification] || 25} chapters of Classification NN`,
    ctaHref: "/#playlists",
    ctaLabel: "Continue NN track →",
    check: (s) => {
      const target = s.videoTotals[VIDEO_IDS.classification] || 0;
      return (
        target > 0 && (s.videoDone[VIDEO_IDS.classification] || 0) >= target
      );
    },
    getProgress: (s) => {
      const target = s.videoTotals[VIDEO_IDS.classification] || 25;
      const current = Math.min(
        target,
        s.videoDone[VIDEO_IDS.classification] || 0
      );
      return { current, target, label: `${current} / ${target} chapters` };
    },
  },
  {
    id: "half-track-distinction",
    title: "Halfway Hero",
    category: "Momentum",
    rarity: "Rare",
    criterion: `Complete ${Math.ceil(TOTAL_CHAPTERS / 2)} of ${TOTAL_CHAPTERS} chapters (50%)`,
    ctaHref: "/#playlists",
    ctaLabel: "Keep going →",
    check: (s) => s.chaptersDone >= Math.ceil(s.totalChapters / 2),
    getProgress: (s) => {
      const target = Math.ceil(s.totalChapters / 2);
      const current = Math.min(target, s.chaptersDone);
      return { current, target, label: `${current} / ${target} chapters` };
    },
  },
  {
    id: "curriculum-laureate",
    title: "Curriculum Finisher",
    category: "Momentum",
    rarity: "Epic",
    criterion: `Complete all ${TOTAL_CHAPTERS} chapters`,
    ctaHref: "/#playlists",
    ctaLabel: "Finish syllabus →",
    check: (s) => s.totalChapters > 0 && s.chaptersDone >= s.totalChapters,
    getProgress: (s) => ({
      current: Math.min(s.totalChapters, s.chaptersDone),
      target: s.totalChapters,
      label: `${Math.min(s.totalChapters, s.chaptersDone)} / ${s.totalChapters} chapters`,
    }),
  },
  {
    id: "first-assessment",
    title: "Arena Entry",
    category: "Tests",
    rarity: "Common",
    criterion: "Complete your first test",
    ctaHref: "/concept-check",
    ctaLabel: "Take first test →",
    check: (s) => s.examsDone >= 1,
    getProgress: (s) => ({
      current: Math.min(1, s.examsDone),
      target: 1,
      label: `${Math.min(1, s.examsDone)} / 1 test`,
    }),
  },
  {
    id: "passing-standard",
    title: "Sharpshooter",
    category: "Tests",
    rarity: "Rare",
    criterion: "Score 75% or higher on any test",
    ctaHref: "/concept-check",
    ctaLabel: "Attempt test →",
    check: (s) => s.bestExamScore >= 75,
    getProgress: (s) => ({
      current: Math.min(75, s.bestExamScore),
      target: 75,
      label: `Best ${s.bestExamScore}% / 75%`,
    }),
  },
  {
    id: "cum-laude",
    title: "High Distinction",
    category: "Honors",
    rarity: "Epic",
    criterion: "Score 85% or higher on any test",
    ctaHref: "/concept-check",
    ctaLabel: "Push for 85%+ →",
    check: (s) => s.bestExamScore >= 85,
    getProgress: (s) => ({
      current: Math.min(85, s.bestExamScore),
      target: 85,
      label: `Best ${s.bestExamScore}% / 85%`,
    }),
  },
  {
    id: "summa-cum-laude",
    title: "Perfectionist",
    category: "Honors",
    rarity: "Legendary",
    criterion: "Score 100% on any test",
    ctaHref: "/concept-check",
    ctaLabel: "Chase 100% →",
    check: (s) => s.bestExamScore === 100,
    getProgress: (s) => ({
      current: Math.min(100, s.bestExamScore),
      target: 100,
      label: `Best ${s.bestExamScore}% / 100%`,
    }),
  },
  {
    id: "comeback-kid",
    title: "Comeback Kid",
    category: "Growth",
    rarity: "Rare",
    criterion: "Retake a test and beat your previous score",
    ctaHref: "/concept-check",
    ctaLabel: "Retake a test →",
    check: (s) => s.hasComeback,
    getProgress: (s) => ({
      current: s.hasComeback ? 1 : 0,
      target: 1,
      label: s.hasComeback ? "Score improved" : "Beat a prior score",
    }),
  },
  {
    id: "complete-examination",
    title: "Triple Threat",
    category: "Tests",
    rarity: "Epic",
    criterion: `Complete all ${TOTAL_EXAMS} tests`,
    ctaHref: "/concept-check",
    ctaLabel: "Take next test →",
    check: (s) => s.totalExams > 0 && s.examsDone >= s.totalExams,
    getProgress: (s) => ({
      current: Math.min(s.totalExams, s.examsDone),
      target: s.totalExams,
      label: `${Math.min(s.totalExams, s.examsDone)} / ${s.totalExams} tests`,
    }),
  },
  {
    id: "first-principles-titan",
    title: "First-Principles Titan",
    category: "Prestige",
    rarity: "Legendary",
    criterion: `Finish all ${TOTAL_CHAPTERS} chapters and pass all ${TOTAL_EXAMS} tests (75%+)`,
    ctaHref: "/concept-check",
    ctaLabel: "Claim legend status →",
    check: (s) =>
      s.totalChapters > 0 &&
      s.chaptersDone >= s.totalChapters &&
      s.totalExams > 0 &&
      s.examsPassed >= s.totalExams,
    getProgress: (s) => {
      const target = s.totalChapters + s.totalExams;
      const current =
        Math.min(s.totalChapters, s.chaptersDone) +
        Math.min(s.totalExams, s.examsPassed);
      return {
        current,
        target,
        label: `${Math.min(s.totalChapters, s.chaptersDone)}/${s.totalChapters} ch · ${s.examsPassed}/${s.totalExams} passed`,
      };
    },
  },
];

function hashUidToCode(uid) {
  // Deterministic 32-bit FNV-1a hash folded into 6 uppercase alphanumeric chars
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < uid.length; i += 1) {
    const ch = uid.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const combined = ((h1 >>> 0) ^ (h2 >>> 0)) >>> 0;
  return combined.toString(36).toUpperCase().padStart(6, "0").slice(-6);
}

function computeCredentialId(authUser) {
  if (!authUser?.uid) return "";
  const createdYear = authUser.metadata?.creationTime
    ? new Date(authUser.metadata.creationTime).getUTCFullYear()
    : NaN;
  const year =
    Number.isFinite(createdYear) && createdYear >= 2024
      ? createdYear
      : new Date().getUTCFullYear();
  return `LJ-MLDL-${year}-${hashUidToCode(authUser.uid)}`;
}

export function computeLevelState(progress, authUser = null) {
  const checkedArr = progress?.checkedChapters || [];
  const checkedSet = new Set(checkedArr);
  const chaptersDone = checkedArr.length;

  const videoDone = {};
  const videoTotals = {};
  for (const v of rawVideos) {
    const chs = v.chapters || [];
    videoTotals[v.youtubeId] = chs.length;
    videoDone[v.youtubeId] = chs.filter((ch) =>
      checkedSet.has(`${v.youtubeId}:${ch.seconds}`)
    ).length;
  }

  const bestScoresObj = progress?.bestScores || {};
  const examScores = Object.values(bestScoresObj).filter((v) =>
    Number.isFinite(v)
  );
  const examsDone = examScores.length;
  const examsPassed = examScores.filter((s) => s >= 75).length;
  const bestExamScore = examsDone ? Math.max(...examScores) : 0;
  const avgExamScore = examsDone
    ? Math.round(examScores.reduce((a, b) => a + b, 0) / examsDone)
    : 0;

  // Detect Comeback Kid: any test where a later attempt beats an earlier score
  const attemptsBySlug = {};
  for (const a of progress?.attempts || []) {
    if (!a?.examSlug || !Number.isFinite(a.scorePct)) continue;
    if (!attemptsBySlug[a.examSlug]) attemptsBySlug[a.examSlug] = [];
    attemptsBySlug[a.examSlug].push(a);
  }
  let hasComeback = false;
  for (const list of Object.values(attemptsBySlug)) {
    if (list.length < 2) continue;
    const chronological = [...list].sort((x, y) =>
      (x.createdAt || "").localeCompare(y.createdAt || "")
    );
    let minSoFar = chronological[0].scorePct;
    for (let i = 1; i < chronological.length; i++) {
      if (chronological[i].scorePct > minSoFar) {
        hasComeback = true;
        break;
      }
      if (chronological[i].scorePct < minSoFar) {
        minSoFar = chronological[i].scorePct;
      }
    }
    if (hasComeback) break;
  }

  const syllabusRatio =
    TOTAL_CHAPTERS > 0 ? Math.min(1, chaptersDone / TOTAL_CHAPTERS) : 0;
  const examSum = examScores.reduce(
    (sum, s) => sum + Math.min(100, Math.max(0, s)),
    0
  );
  const examRatio =
    TOTAL_EXAMS > 0 ? Math.min(1, examSum / (TOTAL_EXAMS * 100)) : 0;

  const masteryScore = Math.round(
    syllabusRatio * SYLLABUS_WEIGHT + examRatio * EXAM_WEIGHT
  );

  let currentIndex = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (masteryScore >= LEVELS[i].minScore) currentIndex = i;
  }

  const currentLevel = LEVELS[currentIndex];
  const nextLevel = LEVELS[currentIndex + 1] || null;
  const span = nextLevel ? nextLevel.minScore - currentLevel.minScore : 1;
  const progressInLevel = nextLevel ? masteryScore - currentLevel.minScore : span;
  const progressPct = nextLevel
    ? Math.max(0, Math.min(100, Math.round((progressInLevel / span) * 100)))
    : 100;
  const pointsToNext = nextLevel
    ? Math.max(0, nextLevel.minScore - masteryScore)
    : 0;

  const hasName = Boolean(
    progress?.profile?.displayName?.trim() || authUser?.displayName?.trim()
  );
  const hasPhoto = Boolean(
    progress?.profile?.photoDataUrl || authUser?.photoURL
  );
  const hasProfileIdentity = hasName && hasPhoto;

  const statsSnapshot = {
    chaptersDone,
    totalChapters: TOTAL_CHAPTERS,
    examsDone,
    examsPassed,
    totalExams: TOTAL_EXAMS,
    bestExamScore,
    hasProfileIdentity,
    videoDone,
    videoTotals,
    hasComeback,
  };

  const achievements = ACHIEVEMENTS.map((ach) => {
    const unlocked = ach.check(statsSnapshot);
    const prog = ach.getProgress
      ? ach.getProgress(statsSnapshot)
      : { current: unlocked ? 1 : 0, target: 1, label: unlocked ? "Earned" : "Locked" };
    return {
      ...ach,
      unlocked,
      progressCurrent: prog.current,
      progressTarget: prog.target,
      progressPct: unlocked ? 100 : pct(prog.current, prog.target),
      progressLabel: prog.label,
    };
  });
  const unlockedAchievements = achievements.filter((a) => a.unlocked);
  const lockedAchievements = achievements.filter((a) => !a.unlocked);

  // Pick the psychologically closest locked badge (highest % progress; tie-break by rarity & smallest remaining work)
  const rarityOrder = { Common: 0, Rare: 1, Epic: 2, Legendary: 3 };
  const nextBadge = lockedAchievements.length
    ? [...lockedAchievements].sort((a, b) => {
        if (b.progressPct !== a.progressPct) return b.progressPct - a.progressPct;
        const ra = rarityOrder[a.rarity] ?? 9;
        const rb = rarityOrder[b.rarity] ?? 9;
        if (ra !== rb) return ra - rb;
        return a.progressTarget - b.progressTarget;
      })[0]
    : null;

  const endorsements = unlockedAchievements.map((a) => a.title);

  return {
    masteryScore,
    syllabusPct: Math.round(syllabusRatio * 100),
    examPct: Math.round(examRatio * 100),
    chaptersDone,
    totalChapters: TOTAL_CHAPTERS,
    examsDone,
    examsPassed,
    totalExams: TOTAL_EXAMS,
    bestExamScore,
    avgExamScore,
    currentIndex,
    currentLevel,
    nextLevel,
    progressPct,
    pointsToNext,
    achievements,
    unlockedAchievements,
    nextBadge,
    endorsements,
    hasProfileIdentity,
    credentialId: computeCredentialId(authUser),
  };
}

export function buildShareText(state, displayName) {
  const who = displayName?.trim() || "";
  const opening = who
    ? `${who} reached ${state.currentLevel.code}: ${state.currentLevel.name} (${state.currentLevel.tag}) on the First-Principles ML & Deep Learning curriculum.`
    : `Just reached ${state.currentLevel.code}: ${state.currentLevel.name} (${state.currentLevel.tag}) on the First-Principles ML & Deep Learning curriculum.`;
  const lines = [
    opening,
    "",
    `• Mastery Score: ${state.masteryScore}%`,
    `• Lessons Completed: ${state.chaptersDone}/${state.totalChapters}`,
    `• Tests Completed: ${state.examsDone}/${state.totalExams}${
      state.examsDone > 0 ? ` (Best: ${state.bestExamScore}%)` : ""
    }`,
    ...(state.credentialId ? [`• Record ID: ${state.credentialId}`] : []),
    "",
    "Built from the math up — derivations, from-scratch Python & PyTorch, and real debugging.",
    SITE_URL,
  ];
  return lines.join("\n");
}

function utf8ToBase64Url(str) {
  if (typeof window === "undefined") {
    if (typeof Buffer !== "undefined") {
      return Buffer.from(str, "utf8")
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
    }
    return "";
  }
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToUtf8(b64url) {
  const padded = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  const full = mod ? padded + "=".repeat(4 - mod) : padded;
  if (typeof window === "undefined") {
    if (typeof Buffer !== "undefined") {
      return Buffer.from(full, "base64").toString("utf8");
    }
    return null;
  }
  const binary = atob(full);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function sanitizeSharePhotoUrl(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim().slice(0, 500);
  if (trimmed.startsWith("https://")) return trimmed;
  if (trimmed.startsWith("http://localhost")) return trimmed;
  if (trimmed.startsWith("/api/avatar/")) return trimmed;
  return "";
}

function sanitizeShareSocial(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim().slice(0, 240);
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return "";
}

/**
 * Encodes a public-only snapshot (never includes email or consent flags).
 */
export function encodeShareProfile({
  state,
  displayName,
  headline,
  photoUrl,
  socialLinks,
}) {
  const s = {};
  if (socialLinks && typeof socialLinks === "object") {
    const li = sanitizeShareSocial(socialLinks.linkedin);
    const x = sanitizeShareSocial(socialLinks.x);
    const gh = sanitizeShareSocial(socialLinks.github);
    const yt = sanitizeShareSocial(socialLinks.youtube);
    if (li) s.li = li;
    if (x) s.x = x;
    if (gh) s.gh = gh;
    if (yt) s.yt = yt;
  }

  const payload = {
    v: 1,
    n: (displayName || "Scholar").slice(0, 60),
    h: (headline || "").slice(0, 120),
    p: sanitizeSharePhotoUrl(photoUrl),
    ...(Object.keys(s).length > 0 ? { s } : {}),
    l: state.currentLevel.id,
    m: state.masteryScore,
    c: state.chaptersDone,
    e: state.examsDone,
    b: state.bestExamScore,
    a: state.unlockedAchievements.map((x) => x.id),
    id: state.credentialId,
    d: new Date().toISOString().slice(0, 10),
  };
  return utf8ToBase64Url(JSON.stringify(payload));
}

export function decodeShareProfile(token) {
  if (!token || typeof token !== "string" || token.length > 4000) return null;
  try {
    const raw = base64UrlToUtf8(token);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || data.v !== 1) return null;
    const level =
      LEVELS.find((l) => l.id === data.l) || LEVELS[0];
    const allowedIds = new Set(Array.isArray(data.a) ? data.a : []);
    const rawS = data.s && typeof data.s === "object" ? data.s : {};
    return {
      displayName: typeof data.n === "string" ? data.n.slice(0, 60) : "Scholar",
      headline: typeof data.h === "string" ? data.h.slice(0, 120) : "",
      photoUrl: sanitizeSharePhotoUrl(data.p),
      socialLinks: {
        linkedin: sanitizeShareSocial(rawS.li),
        x: sanitizeShareSocial(rawS.x),
        github: sanitizeShareSocial(rawS.gh),
        youtube: sanitizeShareSocial(rawS.yt),
      },
      level,
      masteryScore: Number.isFinite(Number(data.m))
        ? Math.max(0, Math.min(100, Math.round(Number(data.m))))
        : 0,
      chaptersDone: Number.isFinite(Number(data.c))
        ? Math.max(0, Math.min(TOTAL_CHAPTERS, Math.round(Number(data.c))))
        : 0,
      totalChapters: TOTAL_CHAPTERS,
      examsDone: Number.isFinite(Number(data.e))
        ? Math.max(0, Math.min(TOTAL_EXAMS, Math.round(Number(data.e))))
        : 0,
      totalExams: TOTAL_EXAMS,
      bestExamScore: Number.isFinite(Number(data.b))
        ? Math.max(0, Math.min(100, Math.round(Number(data.b))))
        : 0,
      achievements: ACHIEVEMENTS.filter((ach) => allowedIds.has(ach.id)),
      credentialId: typeof data.id === "string" ? data.id.slice(0, 32) : "",
      issuedDate: typeof data.d === "string" ? data.d.slice(0, 20) : "",
    };
  } catch {
    return null;
  }
}

export function buildVerifyUrl({
  origin,
  state,
  displayName,
  headline,
  photoUrl,
  socialLinks,
}) {
  const base = origin || SITE_URL;
  if (!state?.credentialId) return `${base}/verify`;
  const token = encodeShareProfile({
    state,
    displayName,
    headline,
    photoUrl,
    socialLinks,
  });
  return `${base}/verify/${encodeURIComponent(state.credentialId)}?view=${token}`;
}

export function buildLinkedInAddCertUrl({ state, verifyUrl, issuedDate }) {
  const d = issuedDate ? new Date(issuedDate) : new Date();
  const year = Number.isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
  const month = Number.isNaN(d.getTime()) ? new Date().getMonth() + 1 : d.getMonth() + 1;
  const params = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: `First-Principles ML & Deep Learning — ${state.currentLevel.name} (${state.currentLevel.tag})`,
    organizationName: "Lochan Jangid",
    issueYear: String(year),
    issueMonth: String(month),
    certUrl: verifyUrl,
    certId: state.credentialId,
  });
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

