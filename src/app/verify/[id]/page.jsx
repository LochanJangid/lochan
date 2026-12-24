import { Suspense } from "react";
import Link from "next/link";
import SiteHeader from "../../../components/SiteHeader";
import SiteFooter from "../../../components/SiteFooter";
import VerifyCredentialClient from "../../../components/VerifyCredentialClient";
import { getProfile } from "../../../lib/profiles";
import { decodeShareProfile } from "../../../lib/levels";

export async function generateMetadata({ params, searchParams }) {
  const id = decodeURIComponent(params?.id || "").toUpperCase();
  const view = searchParams?.view;
  const decoded = typeof view === "string" ? decodeShareProfile(view) : null;

  if (decoded && decoded.credentialId.toUpperCase() === id) {
    const title = `Verified: ${decoded.displayName} — ${decoded.level.name} (${decoded.credentialId})`;
    const description = `${decoded.displayName} attained ${decoded.masteryScore}% mastery (${decoded.chaptersDone}/${decoded.totalChapters} lessons, ${decoded.examsDone}/${decoded.totalExams} tests) on First-Principles ML & Deep Learning.`;
    const imagePath = `/api/certificate-image?view=${encodeURIComponent(view)}`;
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "article",
        images: [
          {
            url: imagePath,
            width: 1200,
            height: 630,
            alt: `Verified certificate ${id}`,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [imagePath],
      },
    };
  }

  return {
    title: `Verify ${id || "Certificate"} | Lochan Jangid`,
    description:
      "Verify a First-Principles Machine Learning & Deep Learning certificate ID.",
  };
}

export default function VerifyIdPage({ params }) {
  const profile = getProfile();
  const certId = decodeURIComponent(params?.id || "");

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader />

      <main>
        <section className="border-b border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-4xl px-6 py-10 md:py-14">
            <Link
              href="/verify"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
            >
              <span aria-hidden="true">←</span>
              <span>Verification lookup</span>
            </Link>
            <p className="mt-4 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-rose-600">
              Credential Verification
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Record {certId.toUpperCase()}
            </h1>
          </div>
        </section>

        <Suspense
          fallback={
            <div className="mx-auto max-w-4xl px-6 py-16 text-sm text-slate-500">
              Verifying record…
            </div>
          }
        >
          <VerifyCredentialClient certId={certId} />
        </Suspense>
      </main>

      <SiteFooter profile={profile} />
    </div>
  );
}
