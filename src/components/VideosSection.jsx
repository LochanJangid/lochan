"use client";

import Link from "next/link";
import { burstConfetti } from "../utils/confetti";
import { writingArticles } from "../../content/writing";

const CHANNEL_URL = "https://www.youtube.com/channel/UCGrWSahWPHDWpfgH48DYuUQ";
const SUBSCRIBE_URL =
  "https://www.youtube.com/channel/UCGrWSahWPHDWpfgH48DYuUQ?sub_confirmation=1";

export default function VideosSection() {
  return (
    <section id="videos" className="mx-auto max-w-6xl px-4 sm:px-6 section-gap">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <div className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--pink)]">
            // 01 // On The Channel
          </div>
          <h2 className="mt-1 font-sans text-3xl sm:text-4xl font-black text-[var(--ink)] tracking-tight">
            Teaching ML deeply from scratch
          </h2>
          <div className="rainbow-bar mt-3" />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/videos"
            onClick={(e) => burstConfetti(e, ["🎬", "📑", "✨"])}
            className="btn-pill bg-[var(--sun)] text-[#1b1840] px-4 py-2 text-xs sm:text-sm font-black"
          >
            All Video Details →
          </Link>

          <a
            href={SUBSCRIBE_URL}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => burstConfetti(e, ["📺", "⭐", "🎉", "🔔"])}
            className="btn-pill bg-[#ff0000] text-white px-4 py-2 text-xs sm:text-sm font-black shadow-[3px_3px_0_var(--shadow)] hover:bg-[#cc0000] inline-flex items-center gap-2"
          >
            <span className="text-sm leading-none">▶</span>
            <span>Subscribe</span>
          </a>

          <a
            href={CHANNEL_URL}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => burstConfetti(e, ["📺", "⭐", "🎉"])}
            className="btn-pill btn-primary px-4 py-2 text-xs sm:text-sm"
          >
            @lochanjangidcoder ↗
          </a>
        </div>
      </div>

      {/* Compact YouTube-First Video Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {writingArticles.map((lecture, idx) => {
          const isTiltLeft = idx % 2 === 0;
          const badgeText = lecture.duration || `${lecture.chapters?.length || 0} Ch`;

          return (
            <Link
              key={lecture.slug}
              href={`/videos?lecture=${lecture.slug}`}
              onClick={(e) => burstConfetti(e, ["▶", "🎬", "✨"])}
              aria-label={`Open full details for ${lecture.title}`}
              className={`box ${
                isTiltLeft ? "box-tilt-left" : "box-tilt-right"
              } p-3 bg-[var(--card)] flex flex-col justify-between group transition-all hover:-translate-y-1`}
            >
              {/* YouTube Thumbnail First */}
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border-2 border-[var(--ink)] bg-black shadow-[2px_2px_0_var(--shadow)]">
                <img
                  src={`https://i.ytimg.com/vi/${lecture.youtubeId}/hqdefault.jpg`}
                  alt={lecture.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-black/25 group-hover:bg-black/15 transition-colors" />

                {/* Play Overlay */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-10 w-14 items-center justify-center rounded-xl border-2 border-[var(--ink)] bg-[var(--sun)] text-[#1b1840] shadow-[2px_2px_0_var(--shadow)] transition-transform group-hover:scale-110">
                    <svg
                      className="ml-0.5 h-5 w-5 fill-current"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>

                {/* Top-left New Badge */}
                {idx === 0 && (
                  <span className="absolute top-2 left-2 rounded-full border border-[var(--ink)] bg-[var(--sun)] px-2 py-0.5 font-mono text-[10px] font-black text-[#1b1840]">
                    NEW
                  </span>
                )}

                {/* Bottom-right Duration / Chapters */}
                <span className="absolute bottom-2 right-2 rounded bg-black/85 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                  {badgeText}
                </span>
              </div>

              {/* Compact Title & Open Details Cue */}
              <div className="mt-3 flex flex-col justify-between flex-1">
                <h3 className="font-sans text-sm sm:text-base font-black text-[var(--ink)] group-hover:text-[var(--periwinkle)] transition-colors leading-snug line-clamp-2">
                  {lecture.title}
                </h3>

                <div className="mt-2 pt-2 border-t border-[var(--ink)]/10 flex items-center justify-between font-mono text-[11px] font-bold text-[var(--mute)]">
                  <span>{lecture.publishedLabel || lecture.publishedAt}</span>
                  <span className="text-[var(--pink)] group-hover:underline">
                    View Details →
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
