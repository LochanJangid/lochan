import Link from "next/link";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import { getProfile } from "../lib/profiles";

export const metadata = {
  title: "404 — Page Not Found | Lochan Jangid",
  description: "The page you are looking for could not be found.",
};

export default function NotFound() {
  const profile = getProfile();

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <SiteHeader />

      <main className="flex flex-1 items-center justify-center px-6 py-20">
        <div className="mx-auto max-w-xl text-center">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-rose-600">
            Error 404
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Gradient vanished here.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            The page, playlist, or verification record you requested does not
            exist. Jump back to the curriculum or test your intuition in the
            interactive lab.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="btn-primary inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold"
            >
              <span>Back to Home</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/lab"
              className="ink-button inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:border-slate-900"
            >
              Interactive Lab
            </Link>
            <Link
              href="/concept-check"
              className="ink-button inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:border-slate-900"
            >
              Assessment Center
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter profile={profile} />
    </div>
  );
}
