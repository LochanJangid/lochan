import { Suspense } from "react";
import Link from "next/link";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";
import ConceptCheckExam from "../../components/ConceptCheckExam";
import { getExams } from "../../lib/exams";
import { getProfile } from "../../lib/profiles";

export const metadata = {
  title: "Assessment Center — Timed Tests | Lochan Jangid",
  description:
    "Formal timed fullscreen assessments covering Linear Regression, Classification & Backprop, and RAG. Pure test environment with no hints or explanations.",
};

export default function ConceptCheckPage() {
  const exams = getExams();
  const profile = getProfile();
  const totalQ = exams.reduce((s, e) => s + e.questions.length, 0);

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

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white">
                Assessment Center
              </span>
              <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-medium text-slate-600">
                {totalQ} questions · {exams.length} tests · Fullscreen
              </span>
            </div>

            <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Timed Assessment.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Strictly test mode—no hints, no walkthroughs, no explanations.
              Select an assessment below to enter full-screen testing.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-12 md:py-16">
          <Suspense
            fallback={
              <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
            }
          >
            <ConceptCheckExam exams={exams} />
          </Suspense>
        </section>
      </main>

      <SiteFooter profile={profile} />
    </div>
  );
}
