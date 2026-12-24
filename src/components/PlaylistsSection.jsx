import Image from "next/image";
import Link from "next/link";

export default function PlaylistsSection({ playlists }) {
  return (
    <section
      id="playlists"
      aria-label="YouTube Playlists"
      className="mx-auto max-w-6xl px-6 py-16 md:py-20"
    >
      <div className="mb-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
            Structured Tracks
          </p>
          <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Playlists designed like courses
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            These playlists are arranged in sequence, but every lecture is
            designed to stand on its own—so you can jump straight into any video
            without watching the previous ones. For the best experience, though,
            watch them in order and code along with me. 🥷
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {playlists.map((pl) => (
          <Link
            key={pl.slug}
            href={pl.href}
            className="course-card group flex flex-col overflow-hidden rounded-2xl"
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-slate-200 bg-slate-100">
              {pl.coverThumbnail && (
                <Image
                  src={pl.coverThumbnail}
                  alt={`${pl.title} playlist cover`}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                />
              )}
              <span className="absolute left-4 top-4 rounded-md bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-900 shadow-sm">
                {pl.level}
              </span>
              <span className="absolute bottom-4 right-4 rounded-md bg-slate-900/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
                {pl.videos.length} lecture{pl.videos.length === 1 ? "" : "s"} ·{" "}
                {pl.totalDurationLabel}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <p className="text-xs font-semibold text-rose-600">
                  {pl.eyebrow}
                </p>
                <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 group-hover:text-rose-600">
                  {pl.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {pl.summary}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs">
                <div className="flex flex-wrap gap-3 text-slate-600">
                  <span>{pl.totalChapters} chapters</span>
                  <span className="text-slate-300">·</span>
                  <span>{pl.totalNotebooks} Colab notebooks</span>
                  <span className="text-slate-300">·</span>
                  <span>{pl.labCount} labs</span>
                </div>
                <span className="font-bold text-slate-900 group-hover:text-rose-600">
                  View curriculum →
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
