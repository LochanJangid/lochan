import { Suspense } from "react";
import Link from "next/link";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";
import LearnerProfileClient from "../../components/LearnerProfileClient";
import { getProfile } from "../../lib/profiles";
import { decodeShareProfile } from "../../lib/levels";

export async function generateMetadata({ searchParams }) {
  const view = searchParams?.view;
  const decoded = typeof view === "string" ? decodeShareProfile(view) : null;

  if (decoded) {
    const title = `${decoded.displayName} — ${decoded.level.name} (${decoded.level.tag}) | Lochan Jangid`;
    const description = `Attained ${decoded.masteryScore}% mastery on First-Principles ML & Deep Learning (${decoded.chaptersDone}/${decoded.totalChapters} lessons, ${decoded.examsDone}/${decoded.totalExams} assessments).`;
    const imagePath = `/api/certificate-image?view=${encodeURIComponent(view)}`;
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "profile",
        images: [
          {
            url: imagePath,
            width: 1200,
            height: 630,
            alt: `${decoded.displayName} academic certificate`,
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
    title: "Profile | Lochan Jangid",
    description:
      "Your First-Principles ML & Deep Learning profile: earned badges, rank progression, mastery breakdown, and shareable credential link.",
  };
}

export default function ProfilePage() {
  const profile = getProfile();

  return (
    <div className="min-h-screen bg-[#f3f7f7] text-slate-900">
      <SiteHeader />

      <main>
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-slate-600 transition hover:text-slate-900"
            >
              <span aria-hidden="true">←</span>
              <span>Back to home</span>
            </Link>

            <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
              <Link
                href="/lab"
                prefetch={true}
                className="whitespace-nowrap transition hover:text-slate-900"
              >
                Labs
              </Link>
              <Link
                href="/concept-check"
                prefetch={true}
                className="whitespace-nowrap transition hover:text-slate-900"
              >
                Tests
              </Link>
              <Link
                href="/discussions"
                prefetch={true}
                className="whitespace-nowrap transition hover:text-slate-900"
              >
                Discussions
              </Link>
            </div>
          </div>
        </div>

        <Suspense
          fallback={
            <div className="mx-auto max-w-6xl px-6 py-16 text-sm text-slate-500">
              Loading profile…
            </div>
          }
        >
          <LearnerProfileClient />
        </Suspense>
      </main>

      <SiteFooter profile={profile} />
    </div>
  );
}
