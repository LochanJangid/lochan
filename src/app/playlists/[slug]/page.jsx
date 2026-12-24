import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "../../../components/SiteHeader";
import SiteFooter from "../../../components/SiteFooter";
import PlaylistCurriculum from "../../../components/PlaylistCurriculum";
import { getPlaylistBySlug, getPlaylists } from "../../../lib/playlists";
import { getProfile } from "../../../lib/profiles";

export function generateStaticParams() {
  return getPlaylists().map((pl) => ({ slug: pl.slug }));
}

export function generateMetadata({ params }) {
  const playlist = getPlaylistBySlug(params.slug);
  if (!playlist) return { title: "Playlist not found" };
  return {
    title: `${playlist.title} — Playlist | Lochan Jangid`,
    description: playlist.summary,
  };
}

export default function PlaylistPage({ params }) {
  const playlist = getPlaylistBySlug(params.slug);
  if (!playlist) notFound();

  const profile = getProfile();
  const otherPlaylists = getPlaylists().filter((p) => p.slug !== playlist.slug);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader />

      <main>
        {/* Course Series Header */}
        <section className="border-b border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-6xl px-6 py-12 md:py-16">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs font-medium text-slate-500"
            >
              <Link href="/" className="transition hover:text-slate-900">
                Home
              </Link>
              <span aria-hidden="true">/</span>
              <Link
                href="/#playlists"
                prefetch={true}
                className="transition hover:text-slate-900"
              >
                Playlists
              </Link>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900">
                {playlist.title}
              </span>
            </nav>

            <div className="mt-6 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
                    {playlist.eyebrow}
                  </span>
                  <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600">
                    {playlist.level}
                  </span>
                </div>

                <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                  {playlist.title}
                </h1>

                <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                  {playlist.summary}
                </p>

                <dl className="mt-6 flex flex-wrap gap-x-7 gap-y-3 border-t border-slate-200 pt-5 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">Lectures</dt>
                    <dd className="font-bold text-slate-900">
                      {playlist.videos.length} full
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Runtime</dt>
                    <dd className="font-bold text-slate-900">
                      {playlist.totalDurationLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Syllabus</dt>
                    <dd className="font-bold text-slate-900">
                      {playlist.totalChapters} chapters
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Notebooks</dt>
                    <dd className="font-bold text-slate-900">
                      {playlist.totalNotebooks} Colab
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Interactive labs</dt>
                    <dd className="font-bold text-slate-900">
                      {playlist.labCount} live
                    </dd>
                  </div>
                </dl>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <a
                    href={playlist.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary inline-flex items-center rounded-lg px-6 py-3 text-sm font-semibold"
                  >
                    Open playlist on YouTube ↗
                  </a>
                  <Link
                    href={playlist.labHref}
                    className="ink-button inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:border-slate-900"
                  >
                    Practice in Interactive Lab →
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    What you&apos;ll master in this track
                  </p>
                  <ul className="mt-4 space-y-3 text-sm text-slate-700">
                    {playlist.outcomes.map((out) => (
                      <li key={out} className="flex items-start gap-2.5">
                        <span
                          className="mt-0.5 text-rose-600"
                          aria-hidden="true"
                        >
                          ✓
                        </span>
                        <span>{out}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-4 text-xs">
                    <span className="font-semibold text-slate-900">
                      Instructor:
                    </span>
                    <span className="text-slate-600">
                      {profile.name} · {profile.education}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Full Curriculum */}
        <section className="mx-auto max-w-6xl px-6 py-14 md:py-16">
          <PlaylistCurriculum videos={playlist.videos} />
        </section>

        {/* Upcoming modules inside this playlist */}
        {playlist.upcoming?.length > 0 && (
          <section className="border-t border-slate-200 bg-slate-50">
            <div className="mx-auto max-w-6xl px-6 py-14">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
                Coming next in {playlist.title}
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                Planned lectures in this playlist
              </h2>
              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
                {playlist.upcoming.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-dashed border-slate-300 bg-white p-5"
                  >
                    <span className="inline-block rounded-md bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      Coming soon
                    </span>
                    <h3 className="mt-3 text-base font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {item.note}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Explore other playlist */}
        {otherPlaylists.length > 0 && (
          <section className="border-t border-slate-200 bg-white">
            <div className="mx-auto max-w-6xl px-6 py-14">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Continue learning
              </p>
              <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
                {otherPlaylists.map((other) => (
                  <Link
                    key={other.slug}
                    href={other.href}
                    className="course-card flex items-center gap-5 rounded-2xl p-4"
                  >
                    {other.coverThumbnail && (
                      <div className="relative h-24 w-40 shrink-0 overflow-hidden rounded-xl border border-slate-200">
                        <Image
                          src={other.coverThumbnail}
                          alt={other.title}
                          fill
                          sizes="160px"
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div>
                      <p className="text-xs font-semibold text-rose-600">
                        {other.eyebrow}
                      </p>
                      <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                        {other.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600">
                        {other.videos.length} lecture
                        {other.videos.length === 1 ? "" : "s"} ·{" "}
                        {other.totalDurationLabel} · {other.totalChapters}{" "}
                        chapters →
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <SiteFooter profile={profile} />
    </div>
  );
}
