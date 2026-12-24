"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useProgress } from "./ProgressProvider";
import {
  LEVELS,
  buildLinkedInAddCertUrl,
  buildShareText,
  buildVerifyUrl,
  computeLevelState,
  encodeShareProfile,
} from "../lib/levels";
import { savePublicCertificate } from "../lib/firebaseClient";
import { SITE_HOST, SITE_URL } from "../lib/siteConfig";
import meImg from "../../assets/me.png";

function SealMark({ color = "#1f2937", className = "h-4 w-4" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke={color} strokeWidth="1.4" />
      <circle cx="12" cy="12" r="6.25" stroke={color} strokeWidth="0.9" opacity="0.5" />
      <path
        d="M9.1 12.2l1.9 1.9 3.9-4.1"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TopographicPattern() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.42]"
      viewBox="0 0 1200 630"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <g stroke="#d8d2c7" strokeWidth="0.9">
        <path d="M-60,520 C120,440 240,560 410,480 C560,410 680,470 860,390 C990,330 1120,370 1260,310" />
        <path d="M-60,552 C130,474 250,588 424,510 C576,442 692,498 872,420 C1002,364 1130,400 1260,342" />
        <path d="M-60,584 C140,508 260,616 438,540 C592,474 704,526 884,450 C1014,398 1140,430 1260,374" />
        <path d="M-60,488 C110,406 230,532 396,450 C544,378 668,442 848,360 C978,296 1110,340 1260,278" />
        <path d="M-60,120 C130,60 270,150 430,88 C580,30 720,108 900,52 C1040,8 1150,48 1260,20" />
        <path d="M-60,152 C140,94 280,180 442,118 C592,62 732,138 912,82 C1052,40 1160,78 1260,52" />
        <path d="M-60,88 C120,26 260,120 418,58 C568,0 708,78 888,22 C1028,-22 1140,18 1260,-10" />
        <ellipse cx="185" cy="315" rx="165" ry="92" transform="rotate(-14 185 315)" opacity="0.55" />
        <ellipse cx="185" cy="315" rx="122" ry="64" transform="rotate(-14 185 315)" opacity="0.45" />
        <ellipse cx="185" cy="315" rx="76" ry="38" transform="rotate(-14 185 315)" opacity="0.35" />
        <ellipse cx="760" cy="195" rx="140" ry="68" transform="rotate(12 760 195)" opacity="0.4" />
        <ellipse cx="760" cy="195" rx="94" ry="42" transform="rotate(12 760 195)" opacity="0.3" />
      </g>
    </svg>
  );
}

function EmptyUserAvatar({ className = "h-14 w-14 text-stone-400" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="32" cy="24" r="11" fill="currentColor" opacity="0.6" />
      <path
        d="M12 56c2-11.5 10.2-18 20-18s18 6.5 20 18"
        fill="currentColor"
        opacity="0.6"
      />
    </svg>
  );
}

function drawEmptyUserAvatar(ctx, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = "#ece8de";
  ctx.fill();
  ctx.clip();

  ctx.fillStyle = "#b5aea0";
  // Head
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.16, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  // Shoulders
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.88, r * 0.68, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function getInitials(name) {
  const clean = (name || "").trim();
  if (!clean || clean === "Your Name") return "ML";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const decodedImageCache = new Map();

function loadImage(src, crossOrigin = null) {
  if (!src) return Promise.resolve(null);
  const cacheKey = `${crossOrigin || "same"}::${src.slice(0, 128)}::${src.length}`;
  if (decodedImageCache.has(cacheKey)) {
    return decodedImageCache.get(cacheKey);
  }
  const promise = new Promise((resolve) => {
    const img = new window.Image();
    if (crossOrigin) img.crossOrigin = crossOrigin;
    img.onload = () => resolve(img);
    img.onerror = () => {
      decodedImageCache.delete(cacheKey);
      resolve(null);
    };
    img.src = src;
  });
  decodedImageCache.set(cacheKey, promise);
  return promise;
}

function drawCircularImage(ctx, img, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  const imgRatio = img.width / img.height;
  let drawW = r * 2;
  let drawH = r * 2;
  if (imgRatio > 1) {
    drawW = drawH * imgRatio;
  } else {
    drawH = drawW / imgRatio;
  }
  ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
  ctx.restore();
}

function drawTopographicOnCanvas(ctx, width, height) {
  ctx.save();
  ctx.strokeStyle = "rgba(210, 203, 191, 0.45)";
  ctx.lineWidth = 1;

  const drawCurve = (yShift) => {
    ctx.beginPath();
    ctx.moveTo(-60, 520 + yShift);
    ctx.bezierCurveTo(120, 440 + yShift, 240, 560 + yShift, 410, 480 + yShift);
    ctx.bezierCurveTo(560, 410 + yShift, 680, 470 + yShift, 860, 390 + yShift);
    ctx.bezierCurveTo(990, 330 + yShift, 1120, 370 + yShift, width + 60, 310 + yShift);
    ctx.stroke();
  };
  [-32, 0, 32, 64].forEach(drawCurve);

  const drawTopCurve = (yShift) => {
    ctx.beginPath();
    ctx.moveTo(-60, 120 + yShift);
    ctx.bezierCurveTo(130, 60 + yShift, 270, 150 + yShift, 430, 88 + yShift);
    ctx.bezierCurveTo(580, 30 + yShift, 720, 108 + yShift, 900, 52 + yShift);
    ctx.bezierCurveTo(1040, 8 + yShift, 1150, 48 + yShift, width + 60, 20 + yShift);
    ctx.stroke();
  };
  [-32, 0, 32].forEach(drawTopCurve);

  [
    [185, 315, 165, 92, -0.24, 0.36],
    [185, 315, 122, 64, -0.24, 0.28],
    [185, 315, 76, 38, -0.24, 0.22],
    [720, 195, 140, 68, 0.21, 0.28],
    [720, 195, 94, 42, 0.21, 0.2],
  ].forEach(([cx, cy, rx, ry, rot, alpha]) => {
    ctx.save();
    ctx.strokeStyle = `rgba(210, 203, 191, ${alpha})`;
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  ctx.restore();
}

function drawCornerBrackets(ctx, x, y, w, h, len, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  // top-left
  ctx.beginPath();
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  // top-right
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  // bottom-left
  ctx.moveTo(x, y + h - len);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + len, y + h);
  // bottom-right
  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let currentY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) ctx.fillText(line, x, currentY);
  return currentY;
}

async function renderCertificateCanvas(state, learnerName, issuedDate, learnerPhotoUrl) {
  const width = 1200;
  const height = 630;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const [creatorImg, learnerImg] = await Promise.all([
    loadImage(meImg.src),
    loadImage(learnerPhotoUrl, "anonymous"),
  ]);

  // Clean archival ivory-white paper
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#fdfcf9");
  bg.addColorStop(1, "#f6f3ec");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Delicate topographic contour lines
  drawTopographicOnCanvas(ctx, width, height);

  // Outer warm-grey border + subtle inner hairline frame
  ctx.strokeStyle = "#d4cfc4";
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  ctx.strokeStyle = "#e6e1d7";
  ctx.lineWidth = 1;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // Refined corner ornaments
  drawCornerBrackets(ctx, 44, 44, width - 88, height - 88, 22, "#b8ae9c");

  // Sophisticated vertical ribbon panel on the right
  const ribX = 918;
  const ribW = 208;
  const ribBottom = 556;
  const notch = 42;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ribX, 24);
  ctx.lineTo(ribX + ribW, 24);
  ctx.lineTo(ribX + ribW, ribBottom);
  ctx.lineTo(ribX + ribW / 2, ribBottom - notch);
  ctx.lineTo(ribX, ribBottom);
  ctx.closePath();
  const ribGrad = ctx.createLinearGradient(ribX, 0, ribX + ribW, 0);
  ribGrad.addColorStop(0, "#1c222b");
  ribGrad.addColorStop(0.5, "#252c38");
  ribGrad.addColorStop(1, "#1a2029");
  ctx.fillStyle = ribGrad;
  ctx.fill();

  // Inner warm-gold hairline inside ribbon
  ctx.strokeStyle = "rgba(216, 204, 179, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ribX + 12, 36);
  ctx.lineTo(ribX + 12, ribBottom - 12);
  ctx.moveTo(ribX + ribW - 12, 36);
  ctx.lineTo(ribX + ribW - 12, ribBottom - 12);
  ctx.stroke();
  ctx.restore();

  // Top label inside ribbon
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(226, 219, 204, 0.85)";
  ctx.font = "600 11px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText("ACADEMIC", ribX + ribW / 2, 114);
  ctx.fillText("CREDENTIAL", ribX + ribW / 2, 132);

  // Small horizontal gold divider inside ribbon
  ctx.strokeStyle = "rgba(216, 204, 179, 0.45)";
  ctx.beginPath();
  ctx.moveTo(ribX + 74, 152);
  ctx.lineTo(ribX + ribW - 74, 152);
  ctx.stroke();

  // Circular certificate seal containing learner's profile photo (or monogram)
  const sealCx = ribX + ribW / 2;
  const sealCy = 290;
  const sealOuterR = 82;

  // Outer engraved seal disc
  ctx.beginPath();
  ctx.arc(sealCx, sealCy, sealOuterR, 0, Math.PI * 2);
  ctx.fillStyle = "#f9f7f2";
  ctx.fill();
  ctx.strokeStyle = "#c8beaa";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(sealCx, sealCy, sealOuterR - 8, 0, Math.PI * 2);
  ctx.strokeStyle = "#e3ddd0";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Learner photo inside seal; show empty user silhouette if not provided
  const photoR = sealOuterR - 14;
  if (learnerImg) {
    drawCircularImage(ctx, learnerImg, sealCx, sealCy, photoR);
  } else {
    drawEmptyUserAvatar(ctx, sealCx, sealCy, photoR);
  }

  // Thin crisp inner photo ring
  ctx.beginPath();
  ctx.arc(sealCx, sealCy, photoR, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(31, 36, 44, 0.16)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Bottom ribbon level code, prominent rank name & mastery
  ctx.fillStyle = "#e5dccb";
  ctx.font = "600 12px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText(state.currentLevel.code, sealCx, 400);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 26px Georgia, Cambria, 'Times New Roman', serif";
  ctx.fillText(state.currentLevel.name, sealCx, 434, ribW - 30);
  ctx.fillStyle = "#e5dccb";
  ctx.font = "600 12px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(state.currentLevel.tag.toUpperCase(), sealCx, 456, ribW - 36);
  ctx.fillStyle = "rgba(226, 219, 204, 0.72)";
  ctx.font = "500 11px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(`${state.masteryScore}% Curriculum Mastery`, sealCx, 480);

  ctx.textAlign = "left";

  // Top-left creator / educator logo (personal profile photo + brand name)
  const logoCx = 104;
  const logoCy = 98;
  const logoR = 24;
  if (creatorImg) {
    drawCircularImage(ctx, creatorImg, logoCx, logoCy, logoR);
  } else {
    ctx.beginPath();
    ctx.arc(logoCx, logoCy, logoR, 0, Math.PI * 2);
    ctx.fillStyle = "#e5e1d8";
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(logoCx, logoCy, logoR + 1, 0, Math.PI * 2);
  ctx.strokeStyle = "#c9c2b5";
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.fillStyle = "#18181b";
  ctx.font = "700 17px Georgia, Cambria, 'Times New Roman', serif";
  ctx.fillText("Lochan Jangid", 140, 94);
  ctx.fillStyle = "#78716c";
  ctx.font = "500 11px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText("FIRST-PRINCIPLES ML & DEEP LEARNING", 140, 112);

  // Subtle eyebrow
  ctx.fillStyle = "#78716c";
  ctx.font = "600 12px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText("CERTIFICATE OF ACHIEVEMENT", 82, 186);

  // Issue date
  ctx.fillStyle = "#78716c";
  ctx.font = "400 14px Georgia, Cambria, 'Times New Roman', serif";
  ctx.fillText(issuedDate, 82, 224);

  // Prominent Learner Name + Title Epithet (e.g. "Name The Builder") colored by current badge level
  const safeLearnerName = learnerName || "Learner Name";
  const levelNameColor = state.currentLevel.nameColor || "#18181b";
  const titleEpithet = ` The ${state.currentLevel.name}`;
  ctx.fillStyle = levelNameColor;
  ctx.font = "700 48px Georgia, Cambria, 'Times New Roman', serif";
  const maxNameLineW = 748;
  const fullNameW = ctx.measureText(safeLearnerName).width;
  ctx.font = "italic 600 32px Georgia, Cambria, 'Times New Roman', serif";
  const epithetW = ctx.measureText(titleEpithet).width;

  if (fullNameW + epithetW <= maxNameLineW) {
    ctx.fillStyle = levelNameColor;
    ctx.font = "700 48px Georgia, Cambria, 'Times New Roman', serif";
    ctx.fillText(safeLearnerName, 82, 284);
    ctx.fillStyle = "#6c6252";
    ctx.font = "italic 600 32px Georgia, Cambria, 'Times New Roman', serif";
    ctx.fillText(titleEpithet, 82 + fullNameW, 282);
  } else {
    ctx.fillStyle = levelNameColor;
    ctx.font = "700 42px Georgia, Cambria, 'Times New Roman', serif";
    ctx.fillText(safeLearnerName, 82, 266, maxNameLineW);
    ctx.fillStyle = "#6c6252";
    ctx.font = "italic 600 24px Georgia, Cambria, 'Times New Roman', serif";
    ctx.fillText(`The ${state.currentLevel.name}`, 82, 294);
  }

  // Thin warm divider line beneath name
  ctx.strokeStyle = "#d8d2c7";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(82, 304);
  ctx.lineTo(838, 304);
  ctx.stroke();

  // Formal statement lead-in
  ctx.fillStyle = "#57534e";
  ctx.font = "italic 16px Georgia, Cambria, 'Times New Roman', serif";
  ctx.fillText("has successfully completed the milestone requirements in", 82, 338);

  // Track Name + Prominent Level Banner
  ctx.fillStyle = "#1f242c";
  ctx.font = "700 26px Georgia, Cambria, 'Times New Roman', serif";
  ctx.fillText("First-Principles Machine Learning & Deep Learning", 82, 372);

  // Prominent "LEVEL X: Builder · Foundations" with big level name
  const codeText = `${state.currentLevel.code}: `;
  const nameText = state.currentLevel.name;
  const tagText = `  ·  ${state.currentLevel.tag}`;

  let levelCursorX = 82;
  ctx.fillStyle = "#6c6252";
  ctx.font = "700 20px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(codeText, levelCursorX, 412);
  levelCursorX += ctx.measureText(codeText).width;

  ctx.fillStyle = "#1f242c";
  ctx.font = "700 34px Georgia, Cambria, 'Times New Roman', serif";
  ctx.fillText(nameText, levelCursorX, 414);
  levelCursorX += ctx.measureText(nameText).width;

  ctx.fillStyle = "#6c6252";
  ctx.font = "600 20px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(tagText, levelCursorX, 412);

  // Short formal completion statement (dynamic real progress)
  ctx.fillStyle = "#57534e";
  ctx.font = "400 14px ui-sans-serif, system-ui, sans-serif";
  const statement = `An independent, math-first curriculum covering derivations, from-scratch Python & PyTorch implementation, and applied ML systems. Recorded progress: ${state.chaptersDone} of ${state.totalChapters} syllabus lessons and ${state.examsDone} of ${state.totalExams} tests${
    state.examsDone > 0 ? ` (highest score: ${state.bestExamScore}%)` : ""
  }.`;
  wrapCanvasText(ctx, statement, 82, 448, 750, 21);

  // Empty signature area — NO generated signature
  ctx.strokeStyle = "#b8b0a1";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(82, 540);
  ctx.lineTo(318, 540);
  ctx.stroke();

  // Bottom verification URL and unique certificate ID (signed-out users see preview label)
  ctx.fillStyle = "#78716c";
  ctx.font = "500 11px ui-monospace, SFMono-Regular, monospace";
  if (state.credentialId) {
    ctx.fillText(`Certificate ID: ${state.credentialId}`, 82, 578);
    ctx.textAlign = "right";
    ctx.fillText(`Verify: ${SITE_HOST}/verify/${state.credentialId}`, 846, 578);
  } else {
    ctx.fillText("Preview — Sign in with Google to issue ID", 82, 578);
    ctx.textAlign = "right";
    ctx.fillText(`Verify: ${SITE_HOST}/verify`, 846, 578);
  }
  ctx.textAlign = "left";

  return canvas;
}

function canvasToBlob(canvas) {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

async function copyTextSafe(text) {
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

export default function LevelWidget() {
  const { progress, hydrated, user, isFirebaseConfigured, loginWithGoogle } =
    useProgress();
  const [open, setOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [learnerImgFailed, setLearnerImgFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [imageCopied, setImageCopied] = useState(false);
  const [shareHint, setShareHint] = useState("");
  const [milestoneNotice, setMilestoneNotice] = useState(null);
  const prevIndexRef = useRef(null);

  const state = useMemo(
    () => computeLevelState(progress, user),
    [progress, user]
  );
  const storedProfile = progress?.profile || {};
  const displayName =
    customName.trim() ||
    storedProfile.displayName?.trim() ||
    user?.displayName ||
    user?.email?.split("@")[0] ||
    "Your Name";
  const uploadedPhoto = storedProfile.photoDataUrl || "";
  const learnerPhotoUrl =
    uploadedPhoto || (!learnerImgFailed ? user?.photoURL || null : null);

  useEffect(() => {
    setLearnerImgFailed(false);
  }, [user?.photoURL, uploadedPhoto]);

  const issuedDate = useMemo(
    () =>
      new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    []
  );

  // Notify cleanly when a higher standing threshold is crossed after initial load
  useEffect(() => {
    if (!hydrated) return;
    if (prevIndexRef.current === null) {
      prevIndexRef.current = state.currentIndex;
      return;
    }
    if (state.currentIndex > prevIndexRef.current) {
      setMilestoneNotice(state.currentLevel);
      const t = setTimeout(() => setMilestoneNotice(null), 6000);
      prevIndexRef.current = state.currentIndex;
      return () => clearTimeout(t);
    }
    prevIndexRef.current = state.currentIndex;
  }, [hydrated, state.currentIndex, state.currentLevel]);

  // Escape & scroll lock while dialog is open
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const shareText = useMemo(
    () => buildShareText(state, displayName === "Your Name" ? "" : displayName),
    [state, displayName]
  );

  const sharePhotoUrl = storedProfile.avatarUrl || user?.photoURL || "";

  const publicShareUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    const resolvedPhoto = sharePhotoUrl
      ? sharePhotoUrl.startsWith("/")
        ? `${window.location.origin}${sharePhotoUrl}`
        : sharePhotoUrl
      : "";
    return buildVerifyUrl({
      origin: window.location.origin,
      state,
      displayName: displayName === "Your Name" ? "Scholar" : displayName,
      headline: storedProfile.headline || "",
      photoUrl: resolvedPhoto,
      socialLinks: {
        linkedin: storedProfile.linkedin || "",
        x: storedProfile.x || "",
        github: storedProfile.github || "",
        youtube: storedProfile.youtube || "",
      },
    });
  }, [
    state,
    displayName,
    storedProfile.headline,
    storedProfile.linkedin,
    storedProfile.x,
    storedProfile.github,
    storedProfile.youtube,
    sharePhotoUrl,
  ]);

  const verifyPath = useMemo(() => {
    if (!state.credentialId) return "/verify";
    const token = encodeShareProfile({
      state,
      displayName: displayName === "Your Name" ? "Scholar" : displayName,
      headline: storedProfile.headline || "",
      photoUrl: sharePhotoUrl,
      socialLinks: {
        linkedin: storedProfile.linkedin || "",
        x: storedProfile.x || "",
        github: storedProfile.github || "",
        youtube: storedProfile.youtube || "",
      },
    });
    return `/verify/${encodeURIComponent(state.credentialId)}?view=${token}`;
  }, [
    state,
    displayName,
    storedProfile.headline,
    storedProfile.linkedin,
    storedProfile.x,
    storedProfile.github,
    storedProfile.youtube,
    sharePhotoUrl,
  ]);

  const linkedInAddCertUrl = useMemo(() => {
    const targetUrl =
      publicShareUrl ||
      (state.credentialId
        ? `${SITE_URL}/verify/${encodeURIComponent(state.credentialId)}`
        : `${SITE_URL}/verify`);
    return buildLinkedInAddCertUrl({
      state,
      verifyUrl: targetUrl,
      issuedDate,
    });
  }, [state, publicShareUrl, issuedDate]);

  const lastPublishedKeyRef = useRef("");

  // Preload certificate images as soon as modal opens for instant PNG exports
  useEffect(() => {
    if (!open) return;
    loadImage(meImg.src);
    if (learnerPhotoUrl) loadImage(learnerPhotoUrl, "anonymous");
  }, [open, learnerPhotoUrl]);

  // Publish non-PII public lookup record only when state actually changes
  useEffect(() => {
    if (!open || !user) return;
    const recordKey = `${state.credentialId}|${displayName}|${storedProfile.headline || ""}|${state.masteryScore}|${state.chaptersDone}|${state.examsDone}|${state.bestExamScore}`;
    if (lastPublishedKeyRef.current === recordKey) return;
    lastPublishedKeyRef.current = recordKey;
    savePublicCertificate(state.credentialId, {
      displayName: displayName === "Your Name" ? "Scholar" : displayName,
      headline: storedProfile.headline || "",
      photoUrl: sharePhotoUrl,
      levelId: state.currentLevel.id,
      masteryScore: state.masteryScore,
      chaptersDone: state.chaptersDone,
      examsDone: state.examsDone,
      bestExamScore: state.bestExamScore,
      achievementIds: state.unlockedAchievements.map((a) => a.id),
      issuedDate: new Date().toISOString().slice(0, 10),
    });
  }, [
    open,
    user,
    state,
    displayName,
    storedProfile.headline,
  ]);

  function isLocalOrigin() {
    if (typeof window === "undefined") return true;
    const h = window.location.hostname;
    return h === "localhost" || h === "127.0.0.1" || h.startsWith("172.") || h.startsWith("192.168.");
  }

  async function handleCopyCaption() {
    const ok = await copyTextSafe(shareText);
    if (ok) {
      setCopied(true);
      setShareHint("Post text copied — paste with Ctrl+V into LinkedIn or X.");
      setTimeout(() => setCopied(false), 2400);
    }
  }

  function triggerPngDownload(canvas) {
    const dataUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `lochan-mldl-${state.currentLevel.name.toLowerCase()}-certificate.png`;
    a.click();
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2400);
  }

  async function handleDownloadPng() {
    const canvas = await renderCertificateCanvas(
      state,
      displayName,
      issuedDate,
      learnerPhotoUrl
    );
    triggerPngDownload(canvas);
    setShareHint("Certificate PNG saved — attach it to your LinkedIn or X post.");
  }

  async function handleCopyImage() {
    const canvas = await renderCertificateCanvas(
      state,
      displayName,
      issuedDate,
      learnerPhotoUrl
    );
    const blob = await canvasToBlob(canvas);
    if (blob && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        setImageCopied(true);
        setShareHint(
          "Certificate image copied — press Ctrl+V in LinkedIn or X to attach it."
        );
        setTimeout(() => setImageCopied(false), 2600);
        return;
      } catch {
        // Fall back to downloading PNG
      }
    }
    triggerPngDownload(canvas);
    setShareHint(
      "Clipboard image blocked here — PNG downloaded instead so you can attach it."
    );
  }

  async function handleShareLinkedIn() {
    const canvas = await renderCertificateCanvas(
      state,
      displayName,
      issuedDate,
      learnerPhotoUrl
    );
    const blob = await canvasToBlob(canvas);

    if (blob && typeof File !== "undefined" && navigator.canShare) {
      const file = new File(
        [blob],
        `lochan-mldl-${state.currentLevel.name.toLowerCase()}-certificate.png`,
        { type: "image/png" }
      );
      if (navigator.canShare({ files: [file], text: shareText })) {
        try {
          await navigator.share({
            files: [file],
            text: shareText,
            title: `${state.currentLevel.code}: ${state.currentLevel.name} — ${state.currentLevel.tag}`,
          });
          setShareHint("Shared with certificate image and text.");
          return;
        } catch (err) {
          if (err?.name === "AbortError") return;
        }
      }
    }

    const isLocal = isLocalOrigin();
    await copyTextSafe(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 3500);

    if (isLocal) {
      triggerPngDownload(canvas);
      setShareHint(
        "PNG downloaded & post text copied. Because this site is running on localhost, LinkedIn cannot crawl your local certificate URL yet — attach the downloaded PNG manually (once deployed to HTTPS, LinkedIn attaches the OG certificate image automatically)."
      );
      window.open(
        `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(
          shareText
        )}`,
        "_blank",
        "noopener,noreferrer"
      );
    } else {
      setShareHint(
        "LinkedIn opened with your live certificate preview URL (caption copied — press Ctrl+V if LinkedIn opens without text)."
      );
      window.open(
        `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
          publicShareUrl
        )}`,
        "_blank",
        "noopener,noreferrer"
      );
    }
  }

  async function handleShareX() {
    const canvas = await renderCertificateCanvas(
      state,
      displayName,
      issuedDate,
      learnerPhotoUrl
    );
    const blob = await canvasToBlob(canvas);

    if (blob && typeof File !== "undefined" && navigator.canShare) {
      const file = new File(
        [blob],
        `lochan-mldl-${state.currentLevel.name.toLowerCase()}-certificate.png`,
        { type: "image/png" }
      );
      if (navigator.canShare({ files: [file], text: shareText })) {
        try {
          await navigator.share({
            files: [file],
            text: shareText,
            title: `${state.currentLevel.code}: ${state.currentLevel.name} — ${state.currentLevel.tag}`,
          });
          setShareHint("Shared with certificate image and text.");
          return;
        } catch (err) {
          if (err?.name === "AbortError") return;
        }
      }
    }

    const isLocal = isLocalOrigin();
    await copyTextSafe(shareText);
    if (isLocal) {
      triggerPngDownload(canvas);
      setShareHint(
        "PNG downloaded & text opened in X. Because this site is running on localhost, X cannot crawl your local URL yet — attach the downloaded PNG manually (once deployed to HTTPS, X attaches the certificate card automatically)."
      );
      window.open(
        `https://x.com/intent/post?text=${encodeURIComponent(shareText)}`,
        "_blank",
        "noopener,noreferrer"
      );
    } else {
      const shortText = `Just reached ${state.currentLevel.code}: ${state.currentLevel.name} (${state.currentLevel.tag}) — ${state.masteryScore}% mastery on First-Principles ML & Deep Learning.`;
      setShareHint("X opened with your live certificate card link.");
      window.open(
        `https://x.com/intent/post?text=${encodeURIComponent(
          shortText
        )}&url=${encodeURIComponent(publicShareUrl)}`,
        "_blank",
        "noopener,noreferrer"
      );
    }
  }

  const level = state.currentLevel;

  return (
    <>
      {/* Discreet fixed top-right credential badge */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Current level: ${level.code} ${level.name}, ${state.masteryScore}% mastery. Open certificate.`}
        className="group fixed right-4 top-[4.6rem] z-30 flex items-center gap-2.5 overflow-hidden rounded-lg border border-slate-200 bg-white/95 py-2 pl-2.5 pr-3 text-left shadow-sm backdrop-blur-md transition hover:border-slate-400 hover:shadow-md sm:right-6"
      >
        <SealMark color={level.sealColor} className="h-5 w-5 shrink-0" />
        <div className="leading-tight">
          <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            {level.code}
          </p>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
            <span>{level.name}</span>
            <span className="font-mono text-[10px] font-medium text-slate-500">
              {state.masteryScore}%
            </span>
          </p>
        </div>
        <span
          aria-hidden="true"
          className="ml-0.5 text-[11px] text-slate-400 transition group-hover:text-slate-800"
        >
          ↗
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-slate-100"
        >
          <span
            className={`block h-full transition-all duration-500 ${level.barClass}`}
            style={{ width: `${state.masteryScore}%` }}
          />
        </span>
      </button>

      {/* Subtle institutional milestone notification */}
      {milestoneNotice && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex max-w-xs items-center gap-3 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white shadow-xl"
        >
          <SealMark color="#e2e8f0" className="h-5 w-5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Level Unlocked
            </p>
            <p className="truncate text-xs font-semibold text-white">
              {milestoneNotice.code} · {milestoneNotice.name} ({milestoneNotice.tag})
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setMilestoneNotice(null);
              setOpen(true);
            }}
            className="shrink-0 rounded border border-slate-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-slate-800"
          >
            View
          </button>
        </div>
      )}

      {/* Academic Certificate Modal */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Course Achievement Certificate"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-stone-950/70 p-3 backdrop-blur-sm sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative my-auto w-full max-w-4xl rounded-xl border border-stone-200 bg-white p-4 shadow-2xl sm:p-7"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
                  Academic Credential
                </p>
                <h2 className="mt-0.5 font-serif text-lg font-bold tracking-tight text-stone-900">
                  {level.code} · {level.name} — {level.tag}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close certificate"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-stone-200 text-sm text-stone-500 transition hover:border-stone-400 hover:text-stone-900"
              >
                ✕
              </button>
            </div>

            {/* Formal Landscape Academic Certificate */}
            <div
              className="relative overflow-hidden border border-[#d4cfc4] bg-gradient-to-br from-[#fdfcf9] to-[#f6f3ec] shadow-inner"
            >
              {/* Delicate topographic contour backdrop */}
              <TopographicPattern />

              {/* Subtle inner warm-grey hairline frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2.5 border border-[#e6e1d7]"
              />

              {/* Thin decorative corner brackets */}
              <span aria-hidden="true" className="pointer-events-none absolute left-4 top-4 h-5 w-5 border-l border-t border-[#b8ae9c]" />
              <span aria-hidden="true" className="pointer-events-none absolute right-4 top-4 h-5 w-5 border-r border-t border-[#b8ae9c]" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-4 left-4 h-5 w-5 border-b border-l border-[#b8ae9c]" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-4 right-4 h-5 w-5 border-b border-r border-[#b8ae9c]" />

              <div className="relative flex flex-col justify-between gap-6 p-7 sm:flex-row sm:gap-4 sm:p-10 md:pr-12">
                {/* Left formal certificate body */}
                <div className="flex min-w-0 flex-1 flex-col justify-between sm:pr-6">
                  <div>
                    {/* Top-left educator identity logo */}
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-[#c9c2b5] bg-[#f4f1ea] shadow-sm">
                        <img
                          src={meImg.src}
                          alt="Lochan Jangid"
                          className="h-full w-full object-cover object-top"
                        />
                      </div>
                      <div className="leading-tight">
                        <p className="font-serif text-base font-bold tracking-tight text-stone-900">
                          Lochan Jangid
                        </p>
                        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-stone-500">
                          First-Principles ML &amp; Deep Learning
                        </p>
                      </div>
                    </div>

                    <p className="mt-7 text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-500">
                      Certificate of Achievement
                    </p>

                    <p className="mt-3 font-serif text-xs text-stone-500">
                      {issuedDate}
                    </p>

                    {/* Prominent recipient name + rank title */}
                    <h3 className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-serif tracking-tight">
                      <span
                        className="text-3xl font-bold sm:text-5xl"
                        style={{ color: level.nameColor || "#18181b" }}
                      >
                        {displayName}
                      </span>
                      <span className="text-xl font-semibold italic text-[#6c6252] sm:text-3xl">
                        The {level.name}
                      </span>
                    </h3>

                    <div className="mt-3 h-px w-full max-w-md bg-[#d8d2c7]" />

                    <p className="mt-3 font-serif text-sm italic text-stone-600">
                      has successfully completed the milestone requirements in
                    </p>

                    <p className="mt-1.5 font-serif text-xl font-bold leading-snug text-[#1f242c] sm:text-2xl">
                      First-Principles Machine Learning &amp; Deep Learning
                    </p>

                    <p className="mt-2 flex flex-wrap items-baseline gap-x-2 text-[#6c6252]">
                      <span className="text-base font-bold uppercase tracking-[0.08em] sm:text-lg">
                        {level.code}:
                      </span>
                      <span className="font-serif text-2xl font-bold tracking-tight text-[#1f242c] sm:text-3xl">
                        {level.name}
                      </span>
                      <span className="text-base font-semibold tracking-[0.04em] sm:text-lg">
                        · {level.tag}
                      </span>
                    </p>

                    <p className="mt-3 max-w-lg text-xs leading-relaxed text-stone-600">
                      An independent, math-first curriculum covering derivations,
                      from-scratch Python &amp; PyTorch implementation, and
                      applied ML systems. Recorded progress:{" "}
                      <span className="font-semibold text-stone-800">
                        {state.chaptersDone} of {state.totalChapters}
                      </span>{" "}
                      syllabus lessons and{" "}
                      <span className="font-semibold text-stone-800">
                        {state.examsDone} of {state.totalExams}
                      </span>{" "}
                      tests
                      {state.examsDone > 0
                        ? ` (highest score: ${state.bestExamScore}%)`
                        : ""}
                      .
                    </p>
                  </div>

                  {/* Empty signature area + verification footer */}
                  <div className="mt-9">
                    {/* Completely empty signature area — no generated signatures */}
                    <div className="h-10 w-52 border-b border-[#b8b0a1]" aria-hidden="true" />

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-stone-500">
                      {state.credentialId ? (
                        <>
                          <Link
                            href={verifyPath}
                            onClick={() => setOpen(false)}
                            className="underline decoration-stone-300 underline-offset-4 transition hover:text-stone-900 hover:decoration-stone-700"
                          >
                            Certificate ID: {state.credentialId}
                          </Link>
                          <Link
                            href={verifyPath}
                            onClick={() => setOpen(false)}
                            className="underline decoration-stone-300 underline-offset-4 transition hover:text-stone-900 hover:decoration-stone-700"
                          >
                            Verify: {SITE_HOST}/verify/{state.credentialId} ↗
                          </Link>
                        </>
                      ) : (
                        <>
                          <span>Preview — Sign in with Google to issue ID</span>
                          <Link
                            href="/verify"
                            onClick={() => setOpen(false)}
                            className="underline decoration-stone-300 underline-offset-4 transition hover:text-stone-900 hover:decoration-stone-700"
                          >
                            Verify: {SITE_HOST}/verify ↗
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right-side vertical ribbon & circular learner seal panel */}
                <div className="flex shrink-0 items-center justify-center sm:w-44 sm:items-stretch">
                  <div
                    className="relative flex w-full max-w-[180px] flex-col items-center justify-start bg-gradient-to-b from-[#1c222b] via-[#252c38] to-[#1a2029] px-4 pb-12 pt-7 text-center shadow-md sm:-my-10 sm:max-w-none sm:pb-16 sm:pt-12"
                    style={{
                      clipPath:
                        "polygon(0 0, 100% 0, 100% 100%, 50% 91%, 0 100%)",
                    }}
                  >
                    {/* Subtle inner hairline accents */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-3 left-2.5 right-2.5 border-x border-[#d8ccb3]/25"
                    />

                    <p className="relative text-[9px] font-semibold uppercase tracking-[0.2em] text-[#e2dbcc]/85">
                      Academic
                      <br />
                      Credential
                    </p>

                    <div
                      aria-hidden="true"
                      className="relative my-3 h-px w-10 bg-[#d8ccb3]/45"
                    />

                    {/* Circular seal displaying learner's photo (empty user avatar if not provided) */}
                    <div className="relative flex h-32 w-32 items-center justify-center rounded-full border-2 border-[#c8beaa] bg-[#f9f7f2] p-1.5 shadow-lg">
                      <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-[#dfd8c8] bg-[#ece8de]">
                        {learnerPhotoUrl ? (
                          <img
                            src={learnerPhotoUrl}
                            alt={displayName}
                            referrerPolicy="no-referrer"
                            onError={() => setLearnerImgFailed(true)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <EmptyUserAvatar className="h-24 w-24 text-[#b5aea0]" />
                        )}
                      </div>
                    </div>

                    <p className="relative mt-4 font-mono text-[10px] font-semibold tracking-[0.14em] text-[#e5dccb]">
                      {level.code}
                    </p>
                    <p className="relative mt-1 font-serif text-xl font-bold tracking-tight text-white">
                      {level.name}
                    </p>
                    <p className="relative mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#e5dccb]">
                      {level.tag}
                    </p>
                    <p className="relative mt-1.5 text-[10px] text-[#e2dbcc]/70">
                      {state.masteryScore}% Curriculum Mastery
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Account gate: official IDs, downloads & sharing require Google Sign-In */}
            {!user ? (
              <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-lg border border-[#d4cfc4] bg-[#fbfaf6] p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold text-stone-900">
                    Sign in with Google to issue &amp; share your certificate
                  </p>
                  <p className="mt-0.5 text-[11px] text-stone-600">
                    Scholar IDs, certificate downloads, and public share links
                    require a Google account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loginWithGoogle}
                  disabled={!isFirebaseConfigured}
                  className="inline-flex shrink-0 items-center gap-2 rounded-md border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-900 shadow-sm transition hover:border-stone-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>Continue with Google</span>
                </button>
              </div>
            ) : (
              <>
                {/* Recipient Name */}
                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <label
                    htmlFor="credential-name"
                    className="text-xs font-medium text-stone-600"
                  >
                    Learner name on certificate
                  </label>
                  <input
                    id="credential-name"
                    type="text"
                    maxLength={40}
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={
                      storedProfile.displayName ||
                      user?.displayName ||
                      user?.email?.split("@")[0] ||
                      "Full name"
                    }
                    className="w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none sm:w-64"
                  />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <Link
                    href="/profile"
                    onClick={() => setOpen(false)}
                    className="font-semibold text-stone-700 underline decoration-stone-300 underline-offset-4 transition hover:text-stone-900 hover:decoration-stone-700"
                  >
                    {learnerPhotoUrl
                      ? "Manage photo, consent & shareable profile →"
                      : "Upload your photo for the seal & get a shareable profile link →"}
                  </Link>
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={linkedInAddCertUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#0a66c2] underline decoration-[#0a66c2]/30 underline-offset-4 transition hover:text-[#004182]"
                    >
                      Add to LinkedIn Profile ↗
                    </a>
                    <Link
                      href={verifyPath}
                      onClick={() => setOpen(false)}
                      className="text-stone-600 transition hover:text-stone-900"
                    >
                      Open Verify Page ↗
                    </Link>
                    <Link
                      href="/terms"
                      onClick={() => setOpen(false)}
                      className="text-stone-500 transition hover:text-stone-900"
                    >
                      Terms &amp; Consent
                    </Link>
                  </div>
                </div>

                {/* Share actions */}
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  <button
                    type="button"
                    onClick={handleShareLinkedIn}
                    className="inline-flex items-center justify-center rounded-md bg-[#0a66c2] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#004182]"
                  >
                    Share on LinkedIn ↗
                  </button>
                  <button
                    type="button"
                    onClick={handleShareX}
                    className="inline-flex items-center justify-center rounded-md border border-stone-900 bg-white px-3 py-2.5 text-xs font-semibold text-stone-900 transition hover:bg-stone-100"
                  >
                    Share on X ↗
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="inline-flex items-center justify-center rounded-md bg-stone-900 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800"
                  >
                    {downloaded ? "PNG Saved" : "Download PNG"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyImage}
                    className="inline-flex items-center justify-center rounded-md border border-stone-300 bg-white px-3 py-2.5 text-xs font-semibold text-stone-700 transition hover:border-stone-900 hover:text-stone-900"
                  >
                    {imageCopied ? "Image copied" : "Copy image"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyCaption}
                    className="col-span-2 inline-flex items-center justify-center rounded-md border border-stone-300 bg-white px-3 py-2.5 text-xs font-semibold text-stone-700 transition hover:border-stone-900 hover:text-stone-900 sm:col-span-1"
                  >
                    {copied ? "Text copied" : "Copy text"}
                  </button>
                </div>

                {shareHint && (
                  <p
                    role="status"
                    className="mt-2.5 rounded-md border border-stone-200 bg-stone-50 px-3 py-2 text-[11px] leading-relaxed text-stone-700"
                  >
                    {shareHint}
                  </p>
                )}

                {/* Previewable post text */}
                <details className="mt-2.5">
                  <summary className="cursor-pointer text-[11px] font-medium text-stone-500 transition hover:text-stone-900">
                    Preview post text
                  </summary>
                  <pre className="mt-1.5 whitespace-pre-wrap rounded-md border border-stone-200 bg-stone-50 p-3 font-sans text-xs leading-relaxed text-stone-700">
                    {shareText}
                  </pre>
                </details>
              </>
            )}

            {/* Level progression roadmap */}
            <div className="mt-5 border-t border-stone-200 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-medium text-stone-500">
                <span className="font-mono uppercase tracking-[0.14em]">
                  Level Roadmap · 40% Syllabus · 60% Tests
                </span>
                <span>
                  {state.nextLevel
                    ? `${state.pointsToNext}% remaining for ${state.nextLevel.name} (${state.nextLevel.tag})`
                    : "Highest level unlocked"}
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                {LEVELS.map((lvl, idx) => {
                  const reached = idx <= state.currentIndex;
                  const current = idx === state.currentIndex;
                  return (
                    <div
                      key={lvl.id}
                      className={`rounded-md border px-2.5 py-2 text-left ${
                        current
                          ? "border-stone-900 bg-stone-900 text-white"
                          : reached
                            ? "border-stone-300 bg-stone-50 text-stone-900"
                            : "border-stone-200 bg-white text-stone-400"
                      }`}
                    >
                      <p className="font-mono text-[9px] font-semibold uppercase tracking-wider opacity-75">
                        {lvl.code}
                      </p>
                      <p className="text-xs font-semibold">{lvl.name}</p>
                      <p className="truncate text-[10px] opacity-80">
                        {lvl.minScore}% · {lvl.tag}
                      </p>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-[10px] text-stone-400">
                {learnerPhotoUrl
                  ? "Self-tracked curriculum progress. Not an accredited degree or third-party certification."
                  : "Upload a photo on your Profile page (or sign in with Google) to display it inside the circular seal. Self-tracked curriculum progress; not an accredited degree or third-party certification."}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
