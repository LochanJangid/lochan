"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import VideoFacade from "./VideoFacade";
import { burstConfetti } from "../utils/confetti";
import { writingArticles } from "../../content/writing";

const CHANNEL_URL = "https://www.youtube.com/channel/UCGrWSahWPHDWpfgH48DYuUQ";
const SUBSCRIBE_URL =
  "https://www.youtube.com/channel/UCGrWSahWPHDWpfgH48DYuUQ?sub_confirmation=1";

export default function VideosStudio() {
  const searchParams = useSearchParams();
  const initialSlug = searchParams.get("lecture");
  const validInitial = writingArticles.some((a) => a.slug === initialSlug)
    ? initialSlug
    : writingArticles[0]?.slug || "";

  const [activeSlug, setActiveSlug] = useState(validInitial);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSeconds, setCurrentSeconds] = useState(0);
  const [showAllChapters, setShowAllChapters] = useState(true);
  const playerRef = useRef(null);

  useEffect(() => {
    const paramSlug = searchParams.get("lecture");
    if (paramSlug && writingArticles.some((a) => a.slug === paramSlug)) {
      setActiveSlug(paramSlug);
      setCurrentSeconds(0);
      setIsPlaying(false);
    }
  }, [searchParams]);

  const activeArticle =
    writingArticles.find((a) => a.slug === activeSlug) ||
    writingArticles[0] ||
    {};
  const chapters = activeArticle.chapters || [];
  const exercises = activeArticle.exercises || [];
  const references = activeArticle.references || [];

  const featuredVideo = {
    slug: activeArticle.slug,
    id: activeArticle.youtubeId || "D8Exwj1_yEQ",
    title: activeArticle.title || "",
    durationLabel:
      activeArticle.durationLabel ||
      activeArticle.duration ||
      `${chapters.length} Chapters`,
    publishedDate:
      activeArticle.publishedLabel || activeArticle.publishedAt || "",
    whyMade: activeArticle.whyMade || activeArticle.summary || "",
    summary: activeArticle.summary || "",
    tags: activeArticle.tags || [],
    colabUrl: activeArticle.repoUrl || null,
    articleUrl: `/writing/${activeArticle.slug}`,
    youtubeUrl: `https://www.youtube.com/watch?v=${activeArticle.youtubeId}`,
  };

  const handlePlayClick = (e) => {
    burstConfetti(e, ["▶", "🍿", "🧠", "✨"]);
    setIsPlaying(true);
  };

  const handleChapterClick = (seconds, e) => {
    burstConfetti(e, ["⏱️", "▶", "⚡"]);
    setCurrentSeconds(seconds);
    setIsPlaying(true);
    if (playerRef.current) {
      playerRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handleSelectVideoCard = (slug, e) => {
    burstConfetti(e, ["🎬", "▶", "✨"]);
    setActiveSlug(slug);
    setCurrentSeconds(0);
    setIsPlaying(true);
    if (playerRef.current) {
      playerRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <main className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Breadcrumb */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[var(--mute)]">
          <Link href="/" className="hover:text-[var(--pink)] transition-colors">
            lochan.dev
          </Link>
          <span>/</span>
          <span className="text-[var(--ink)] font-bold">videos</span>
        </div>

        <Link
          href="/#videos"
          className="font-mono text-xs font-bold text-[var(--mute)] hover:text-[var(--ink)] transition-colors"
        >
          ← Back to Home
        </Link>
      </div>

      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <div className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--pink)]">
            // Video Studio &amp; Lecture Details
          </div>
          <h1 className="mt-1 font-sans text-3xl sm:text-5xl font-black text-[var(--ink)] tracking-tight">
            Teaching ML deeply from scratch
          </h1>
          <div className="rainbow-bar mt-3" />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href={SUBSCRIBE_URL}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => burstConfetti(e, ["📺", "⭐", "🎉", "🔔"])}
            className="btn-pill bg-[#ff0000] text-white px-5 py-2.5 text-xs sm:text-sm font-black shadow-[3px_3px_0_var(--shadow)] hover:bg-[#cc0000] inline-flex items-center gap-2"
          >
            <span className="text-base leading-none">▶</span>
            <span>Subscribe on YouTube</span>
          </a>

          <a
            href={CHANNEL_URL}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => burstConfetti(e, ["📺", "⭐", "🎉"])}
            className="btn-pill btn-primary px-5 py-2.5 text-xs sm:text-sm"
          >
            Visit @lochanjangidcoder ↗
          </a>
        </div>
      </div>

      {/* Lecture Switcher Tabs */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--mute)] mr-1">
          Select Lecture:
        </span>
        {writingArticles.map((lecture) => {
          const isCurrent = lecture.slug === activeArticle.slug;
          return (
            <button
              key={lecture.slug}
              type="button"
              onClick={(e) => {
                burstConfetti(e, [lecture.emoji || "🎬", "✨"]);
                setActiveSlug(lecture.slug);
                setCurrentSeconds(0);
                setIsPlaying(false);
              }}
              className={`chip cursor-pointer text-xs font-bold transition-all ${
                isCurrent
                  ? "bg-[var(--sun)] text-[#1b1840] shadow-[2px_2px_0_var(--shadow)]"
                  : "bg-[var(--card)] text-[var(--ink)] hover:bg-[var(--periwinkle)]/20"
              }`}
            >
              <span>{lecture.emoji || "🎬"}</span>
              <span className="truncate max-w-[240px]">{lecture.title}</span>
            </button>
          );
        })}
      </div>

      {/* Main Grid: Featured Video Player & Details (8 cols) + Secondary Cards (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 box p-5 sm:p-7 bg-[var(--card)] flex flex-col">
          {/* Card Meta Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--ink)]/15 pb-4 mb-5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-red-600 animate-pulse" />
              <span className="font-mono text-xs font-bold uppercase tracking-wide text-[var(--ink)]">
                PUBLISHED // {featuredVideo.publishedDate}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {activeArticle.prerequisites && (
                <span className="rounded-full border border-[var(--ink)] bg-[var(--aqua)] px-2.5 py-0.5 font-mono text-xs font-black text-[#1b1840]">
                  Prereq: {activeArticle.prerequisites}
                </span>
              )}
              <span className="rounded-full border border-[var(--ink)] bg-[var(--sun)] px-2.5 py-0.5 font-mono text-xs font-black text-[#1b1840]">
                ⏱ {featuredVideo.durationLabel}
              </span>
            </div>
          </div>

          {/* Click-to-load Facade & In-Place Video Player Frame */}
          <div
            ref={playerRef}
            id="featured-video-player"
            className="relative aspect-video w-full overflow-hidden rounded-xl border-2 border-[var(--ink)] bg-black shadow-[3px_3px_0_var(--shadow)]"
          >
            {isPlaying ? (
              <iframe
                key={`${featuredVideo.id}-${currentSeconds}`}
                src={`https://www.youtube-nocookie.com/embed/${featuredVideo.id}?autoplay=1&start=${currentSeconds}&rel=0`}
                title={featuredVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : (
              <button
                type="button"
                onClick={handlePlayClick}
                aria-label={`Play ${featuredVideo.title}`}
                className="group relative h-full w-full cursor-pointer overflow-hidden text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--periwinkle)]"
              >
                <Image
                  src={`https://i.ytimg.com/vi/${featuredVideo.id}/hqdefault.jpg`}
                  alt={featuredVideo.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 800px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  priority
                />
                <div className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-colors" />

                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="btn-pill flex items-center gap-3 bg-[var(--sun)] px-6 py-3 text-[#1b1840] shadow-[4px_4px_0_var(--shadow)] transition-transform group-hover:scale-110">
                    <span className="text-xl">▶</span>
                    <span className="font-sans text-sm sm:text-base font-black tracking-wide">
                      WATCH LECTURE
                    </span>
                  </div>
                </div>

                <div className="absolute bottom-3 left-3 rounded-md bg-black/80 px-2.5 py-1 font-mono text-xs text-white">
                  Click to load video (privacy friendly)
                </div>
              </button>
            )}
          </div>

          {/* Title & Full Description */}
          <h2 className="mt-5 font-sans text-xl sm:text-2xl font-black text-[var(--ink)] leading-snug">
            {featuredVideo.title}
          </h2>
          <p className="mt-2.5 font-sans text-sm sm:text-base text-[var(--mute)] leading-relaxed">
            {featuredVideo.summary}
          </p>

          {/* Tags */}
          <div className="mt-4 flex flex-wrap gap-2">
            {featuredVideo.tags.map((tag) => (
              <span
                key={tag}
                className="chip bg-[var(--periwinkle)]/20 text-[var(--ink)] text-xs font-bold"
              >
                #{tag}
              </span>
            ))}
          </div>

          {/* Interactive Chapters List */}
          {chapters.length > 0 && (
            <div className="mt-6 rounded-2xl border-2 border-[var(--ink)]/20 bg-[var(--bg)] p-4 sm:p-5">
              <div className="flex items-center justify-between border-b-2 border-[var(--ink)]/15 pb-2.5 mb-3">
                <span className="font-mono text-xs font-black uppercase tracking-wider text-[var(--ink)]">
                  // Lesson Timeline &amp; Chapters ({chapters.length})
                </span>
                <button
                  type="button"
                  onClick={() => setShowAllChapters(!showAllChapters)}
                  className="font-mono text-xs font-bold text-[var(--ink)] underline hover:text-[var(--pink)] cursor-pointer"
                >
                  {showAllChapters ? "Collapse ↑" : "Show All ↓"}
                </button>
              </div>

              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {(showAllChapters ? chapters : chapters.slice(0, 6)).map((ch, i) => {
                  const isActive = isPlaying && currentSeconds === ch.seconds;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={(e) => handleChapterClick(ch.seconds, e)}
                      title={`Jump to ${ch.time} in video frame`}
                      className={`w-full flex items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-xs text-left transition-all cursor-pointer ${
                        isActive
                          ? "bg-[var(--sun)] text-[#1b1840] font-black shadow-[2px_2px_0_var(--shadow)]"
                          : "hover:bg-[var(--card)] text-[var(--ink)]"
                      }`}
                    >
                      <span className="font-mono font-bold shrink-0">{ch.time}</span>
                      <span className="flex-1 font-sans truncate">{ch.title}</span>
                      <span className="font-mono text-[11px] font-bold text-[var(--pink)] shrink-0">
                        {isActive ? "● PLAYING" : "▶ JUMP"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Suggested Exercises */}
          {exercises.length > 0 && (
            <div className="mt-6 rounded-2xl border-2 border-[var(--ink)]/20 bg-[var(--bg)] p-4 sm:p-5">
              <span className="font-mono text-xs font-black uppercase tracking-wider text-[var(--pink)] block mb-3">
                // Suggested Exercises ({exercises.length})
              </span>
              <div className="space-y-3">
                {exercises.map((ex) => (
                  <div
                    key={ex.id}
                    className="rounded-xl border border-[var(--ink)]/20 bg-[var(--card)] p-3.5"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="rounded bg-[var(--sun)] px-1.5 py-0.5 font-mono text-[11px] font-black text-[#1b1840]">
                        {ex.id}
                      </span>
                      <h3 className="font-sans text-sm font-black text-[var(--ink)]">
                        {ex.title}
                      </h3>
                    </div>
                    <p className="font-sans text-xs sm:text-sm text-[var(--mute)] leading-relaxed">
                      {ex.prompt}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* References */}
          {references.length > 0 && (
            <div className="mt-6 rounded-2xl border-2 border-[var(--ink)]/20 bg-[var(--bg)] p-4 sm:p-5">
              <span className="font-mono text-xs font-black uppercase tracking-wider text-[var(--periwinkle)] block mb-2.5">
                // References &amp; Supplementary Links
              </span>
              <div className="flex flex-wrap gap-2">
                {references.map((ref) => (
                  <a
                    key={ref.url}
                    href={ref.url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-pill btn-secondary px-3 py-1.5 text-xs font-bold"
                  >
                    {ref.label} ↗
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Links Row */}
          <div className="mt-6 pt-4 border-t-2 border-[var(--ink)]/15 flex flex-wrap items-center gap-3">
            <Link
              href={featuredVideo.articleUrl}
              className="btn-pill btn-primary px-4 py-2 text-xs sm:text-sm font-bold"
            >
              📖 Full Study Notes &amp; Code →
            </Link>

            <a
              href={featuredVideo.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-pill btn-secondary px-4 py-2 text-xs sm:text-sm font-bold"
            >
              ▶ Watch on YouTube ↗
            </a>

            {featuredVideo.colabUrl && (
              <a
                href={featuredVideo.colabUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-pill btn-secondary px-4 py-2 text-xs sm:text-sm font-bold"
              >
                ⚡ Colab Notebook ↗
              </a>
            )}
          </div>
        </div>

        {/* Right Sidebar Cards (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {/* MNIST Project Showcase */}
          <div className="box box-sun box-tilt-right p-5 sm:p-6 text-[#1b1840]">
            <div className="flex items-center justify-between border-b-2 border-[#1b1840]/20 pb-3">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#1b1840]">
                PROJECT SHOWCASE // LIVE DEMO
              </span>
              <span className="rounded-full border border-[#1b1840] bg-[#1b1840] px-2 py-0.5 font-mono text-xs font-bold text-[var(--sun)]">
                SHIPPED
              </span>
            </div>

            <div className="mt-4">
              <span className="text-3xl" aria-hidden="true">
                ✏️
              </span>
              <h3 className="mt-2 font-sans text-xl font-black text-[#1b1840]">
                MNIST Digit Recognition
              </h3>
              <p className="mt-2 font-sans text-xs sm:text-sm text-[#1b1840] leading-relaxed">
                Draw a digit on a 28×28 web canvas; a trained neural network transforms it into 784
                numerical features and predicts the digit class in real time.
              </p>

              <div className="mt-4 pt-3 border-t-2 border-[#1b1840]/20 flex flex-wrap items-center gap-3">
                <Link
                  href="/work/mnist#demo"
                  className="font-mono text-xs font-black underline hover:no-underline text-[#1b1840]"
                >
                  Try Live Drawing Canvas →
                </Link>
                <Link
                  href="/work/mnist"
                  className="font-mono text-xs font-bold text-[#1b1840] hover:underline"
                >
                  Case Study →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* All Lectures Quick Switcher Cards */}
      <section className="mt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
          <div>
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--periwinkle)]">
              // Complete Lecture Catalog
            </div>
            <h2 className="mt-1 font-sans text-2xl font-black text-[var(--ink)]">
              Browse All Lectures ({writingArticles.length})
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {writingArticles.map((lecture, idx) => {
            const isSelected = lecture.slug === activeArticle.slug;
            return (
              <div
                key={lecture.slug}
                className={`box ${
                  idx % 2 === 0 ? "box-tilt-left" : "box-tilt-right"
                } p-4 sm:p-5 bg-[var(--card)] flex flex-col justify-between ${
                  isSelected ? "ring-4 ring-[var(--sun)]" : ""
                }`}
              >
                <div>
                  <div className="mb-3 overflow-hidden rounded-xl border-2 border-[var(--ink)] shadow-[2px_2px_0_var(--shadow)]">
                    <VideoFacade
                      youtubeId={lecture.youtubeId}
                      title={lecture.title}
                      duration={lecture.duration}
                    />
                  </div>
                  <h3 className="font-sans text-lg font-black text-[var(--ink)]">
                    {lecture.title}
                  </h3>
                  <p className="mt-1.5 font-sans text-xs sm:text-sm text-[var(--mute)] line-clamp-2">
                    {lecture.summary}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--ink)]/15 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => handleSelectVideoCard(lecture.slug, e)}
                    className={`btn-pill px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      isSelected ? "bg-[var(--sun)] text-[#1b1840]" : "btn-primary"
                    }`}
                  >
                    {isSelected ? "● Loaded Above" : "Load Chapters Above ▶"}
                  </button>
                  <Link
                    href={`/writing/${lecture.slug}`}
                    className="btn-pill btn-secondary px-3 py-1.5 text-xs font-bold"
                  >
                    Study Notes →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
