import Link from "next/link";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import HeroSection from "../components/HeroSection";
import PlaylistsSection from "../components/PlaylistsSection";
import VideosSection from "../components/VideosSection";
import ContactSection from "../components/ContactSection";
import { getProfile } from "../lib/profiles";
import { getPlaylists } from "../lib/playlists";
import { getVideos } from "../lib/videos";

export default function HomePage() {
  const profile = getProfile();
  const playlists = getPlaylists();
  const videos = getVideos();

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader />

      <main>
        <HeroSection profile={profile} />
        <PlaylistsSection playlists={playlists} />
        <div className="border-y border-slate-200 bg-slate-50/70">
          <VideosSection videos={videos} youtube={profile.youtube} />
        </div>

        {/* Clean Lab CTA Band */}
        <section
          aria-label="Interactive Lab"
          className="mx-auto max-w-6xl px-6 py-14"
        >
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-slate-900 px-8 py-9 text-white sm:flex-row sm:items-center sm:px-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-rose-400">
                Interactive Browser Lab
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white">
                Test all 7 lecture concepts hands-on before you code.
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Gradient descent, feature scaling, Softmax overflow, log-likelihood, manual backprop, TF-IDF chunking, and RRF.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/lab"
                className="btn-primary inline-flex shrink-0 items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold"
              >
                <span>Open Lab</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/concept-check"
                className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-600 bg-slate-800 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
              >
                <span>Take Test</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        <ContactSection profile={profile} />
      </main>

      <SiteFooter profile={profile} />
    </div>
  );
}
