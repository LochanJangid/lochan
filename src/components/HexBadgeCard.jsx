"use client";

export const BADGE_META = {
  initiation: {
    icon: "book",
    tone: "emerald",
    badgeNote: "Completed your first chapter",
  },
  "foundational-rigor": {
    icon: "layers",
    tone: "emerald",
    badgeNote: "Completed 10 chapters",
  },
  "linear-master": {
    icon: "trend",
    tone: "teal",
    badgeNote: "Finished Linear Regression & GD",
  },
  "rag-builder": {
    icon: "search",
    tone: "teal",
    badgeNote: "Finished RAG: Zero to Hero",
  },
  "backprop-architect": {
    icon: "cpu",
    tone: "indigo",
    badgeNote: "Finished Classification NN",
  },
  "half-track-distinction": {
    icon: "flag",
    tone: "emerald",
    badgeNote: "Completed 50% of all chapters",
  },
  "curriculum-laureate": {
    icon: "trophy",
    tone: "indigo",
    badgeNote: "Completed all 61 chapters",
  },
  "first-assessment": {
    icon: "target",
    tone: "navy",
    badgeNote: "Completed your first test",
  },
  "passing-standard": {
    icon: "check",
    tone: "navy",
    badgeNote: "Scored 75%+ on a test",
  },
  "cum-laude": {
    icon: "medal",
    tone: "gold",
    badgeNote: "Scored 85%+ on a test",
  },
  "summa-cum-laude": {
    icon: "crown",
    tone: "gold",
    badgeNote: "Scored 100% on a test",
  },
  "comeback-kid": {
    icon: "arrowUp",
    tone: "rose",
    badgeNote: "Beat your previous test score",
  },
  "complete-examination": {
    icon: "bolt",
    tone: "indigo",
    badgeNote: "Completed all 3 tests",
  },
  "first-principles-titan": {
    icon: "flame",
    tone: "gold",
    badgeNote: "Finished all chapters & passed all tests",
  },
};

const TONE_GRADIENTS = {
  emerald: { start: "#10b981", end: "#065f46", ring: "#6ee7b7" },
  teal: { start: "#0d9488", end: "#115e59", ring: "#5eead4" },
  navy: { start: "#334155", end: "#0f172a", ring: "#94a3b8" },
  indigo: { start: "#4f46e5", end: "#1e1b4b", ring: "#a5b4fc" },
  rose: { start: "#e11d48", end: "#881337", ring: "#fda4af" },
  gold: { start: "#f59e0b", end: "#78350f", ring: "#fde68a" },
};

const RARITY_STYLES = {
  Common: "bg-slate-100 text-slate-600 border-slate-200",
  Rare: "bg-teal-50 text-teal-700 border-teal-200",
  Epic: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Legendary: "bg-amber-50 text-amber-800 border-amber-300",
};

export function BadgeGlyph({ name, className = "h-7 w-7" }) {
  switch (name) {
    case "book":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      );
    case "layers":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </svg>
      );
    case "trend":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
          <polyline points="16 7 22 7 22 13" />
        </svg>
      );
    case "search":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
          <path d="M8 11h6M11 8v6" />
        </svg>
      );
    case "cpu":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="6" y="6" width="12" height="12" rx="2" />
          <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
        </svg>
      );
    case "flag":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
          <line x1="4" y1="22" x2="4" y2="15" />
        </svg>
      );
    case "trophy":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
        </svg>
      );
    case "target":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      );
    case "check":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      );
    case "medal":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="6" />
          <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
        </svg>
      );
    case "crown":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
        </svg>
      );
    case "arrowUp":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 19V5" />
          <path d="m5 12 7-7 7 7" />
        </svg>
      );
    case "bolt":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      );
    case "flame":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
        </svg>
      );
    default:
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
  }
}

export default function HexBadgeCard({
  ach,
  unlocked,
  idPrefix = "hex",
  compact = false,
  showProgress = false,
}) {
  const meta = BADGE_META[ach.id] || {
    icon: "shield",
    tone: "navy",
    badgeNote: ach.criterion,
  };
  const tone = TONE_GRADIENTS[meta.tone] || TONE_GRADIENTS.navy;
  const gradId = `${idPrefix}-${ach.id}`;
  const rarity = ach.rarity || "Common";
  const rarityClass = RARITY_STYLES[rarity] || RARITY_STYLES.Common;
  const pct = Number.isFinite(ach.progressPct) ? ach.progressPct : 0;

  return (
    <div
      className={`group flex flex-col items-center rounded-xl border text-center transition ${
        compact ? "p-3" : "p-3.5"
      } ${
        unlocked
          ? "border-slate-200 bg-white shadow-sm hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
          : pct > 0 && showProgress
            ? "border-slate-300 bg-white/80 hover:border-emerald-400"
            : "border-dashed border-slate-200 bg-slate-50/70 opacity-80 hover:opacity-100"
      }`}
    >
      {/* Rarity tag */}
      <span
        className={`mb-1.5 inline-flex rounded-full border px-2 py-0.5 font-mono text-[8.5px] font-bold uppercase tracking-wider ${
          unlocked ? rarityClass : "border-slate-200 bg-slate-100 text-slate-400"
        }`}
      >
        {rarity}
      </span>

      <div
        className={`relative flex items-center justify-center ${
          compact ? "h-[70px] w-[62px]" : "h-[86px] w-[78px]"
        }`}
      >
        <svg
          viewBox="0 0 100 112"
          className="h-full w-full drop-shadow-sm"
          aria-hidden="true"
        >
          {unlocked && (
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={tone.start} />
                <stop offset="100%" stopColor={tone.end} />
              </linearGradient>
            </defs>
          )}
          <polygon
            points="50,3 95,29 95,83 50,109 5,83 5,29"
            fill={unlocked ? `url(#${gradId})` : "#e2e8f0"}
            stroke={unlocked ? tone.ring : pct > 0 && showProgress ? "#94a3b8" : "#cbd5e1"}
            strokeWidth={unlocked ? "3" : "2"}
          />
          <polygon
            points="50,12 87,33 87,79 50,100 13,79 13,33"
            fill="none"
            stroke={unlocked ? "rgba(255,255,255,0.35)" : "rgba(148,163,184,0.35)"}
            strokeWidth="1.5"
          />
        </svg>

        <div
          className={`absolute inset-0 flex items-center justify-center ${
            unlocked ? "text-white" : pct > 0 && showProgress ? "text-slate-600" : "text-slate-400"
          }`}
        >
          <BadgeGlyph
            name={meta.icon}
            className={compact ? "h-6 w-6" : "h-7 w-7"}
          />
        </div>
      </div>

      <h3 className="mt-2 text-xs font-bold leading-snug text-slate-900">
        {ach.title}
      </h3>
      <p className="mt-1 text-[10.5px] leading-snug text-slate-500">
        {unlocked ? meta.badgeNote : ach.criterion}
      </p>

      {unlocked && (
        <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9.5px] font-semibold text-emerald-700">
          <span aria-hidden="true">✓</span> Earned
        </span>
      )}

      {/* Near-miss progress bar for locked badges (owner view only) */}
      {!unlocked && showProgress && (
        <div className="mt-2.5 w-full">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-500"
              style={{ width: `${Math.max(pct, pct > 0 ? 6 : 0)}%` }}
            />
          </div>
          {ach.progressLabel && (
            <p className="mt-1 font-mono text-[9.5px] font-semibold text-slate-500">
              {ach.progressLabel}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
