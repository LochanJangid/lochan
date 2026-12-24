import Link from "next/link";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";
import LabWorkspace from "../../components/LabWorkspace";
import { getProfile } from "../../lib/profiles";

export const metadata = {
  title: "Interactive Lab — Try Every Lecture | Lochan Jangid",
  description:
    "Hands-on browser sandboxes built straight from Lochan Jangid's YouTube lecture transcripts: gradient descent, feature scaling, Softmax stability, log-likelihood, manual backprop, chunking/TF-IDF, and Reciprocal Rank Fusion.",
};

export default function LabPage() {
  const profile = getProfile();

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader />

      <main>
        <section className="border-b border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-6xl px-6 py-12 md:py-16">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
            >
              <span aria-hidden="true">←</span>
              <span>Back to home</span>
            </Link>

            <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Verify every concept{" "}
              <span className="text-rose-600">live</span>.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Choose a lecture below to explore its interactive sandboxes. Only
              one lecture&apos;s labs are shown at a time so you can focus
              without clutter.
            </p>
          </div>
        </section>

        <LabWorkspace />
      </main>

      <SiteFooter profile={profile} />
    </div>
  );
}
