import { Suspense } from "react";
import Link from "next/link";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";
import VerifyCredentialClient from "../../components/VerifyCredentialClient";
import { getProfile } from "../../lib/profiles";

export const metadata = {
  title: "Verify Certificate | Lochan Jangid",
  description:
    "Verify a First-Principles Machine Learning & Deep Learning certificate ID or verification link issued on Lochan Jangid's platform.",
};

export default function VerifyIndexPage() {
  const profile = getProfile();

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader />

      <main>
        <section className="border-b border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-4xl px-6 py-10 md:py-14">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
            >
              <span aria-hidden="true">←</span>
              <span>Back to home</span>
            </Link>
            <p className="mt-4 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-rose-600">
              Credential Verification
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Verify a Certificate
            </h1>
          </div>
        </section>

        <Suspense
          fallback={
            <div className="mx-auto max-w-4xl px-6 py-16 text-sm text-slate-500">
              Loading verifier…
            </div>
          }
        >
          <VerifyCredentialClient certId="" />
        </Suspense>
      </main>

      <SiteFooter profile={profile} />
    </div>
  );
}
