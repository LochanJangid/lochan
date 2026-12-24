import Link from "next/link";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";
import DiscussionsClient from "../../components/DiscussionsClient";
import { getProfile } from "../../lib/profiles";
import { listDiscussions } from "../../lib/discussionsStore";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Discussions | Lochan Jangid",
  description:
    "Ask questions about lectures, share Python & PyTorch code snippets, debug ML concepts, and discuss with fellow learners.",
};

export default async function DiscussionsPage() {
  const profile = getProfile();
  let initialData = null;
  try {
    initialData = await listDiscussions({ sort: "latest" });
  } catch (err) {
    console.error("[discussions/page] failed to preload discussions:", err);
  }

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
                href="/#lectures"
                className="whitespace-nowrap transition hover:text-slate-900"
              >
                Lectures
              </Link>
              <Link
                href="/lab"
                className="whitespace-nowrap transition hover:text-slate-900"
              >
                Labs
              </Link>
              <Link
                href="/concept-check"
                className="whitespace-nowrap transition hover:text-slate-900"
              >
                Tests
              </Link>
            </div>
          </div>
        </div>

        <DiscussionsClient initialData={initialData} />
      </main>

      <SiteFooter profile={profile} />
    </div>
  );
}
