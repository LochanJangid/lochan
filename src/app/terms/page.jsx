import Link from "next/link";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";
import { getProfile } from "../../lib/profiles";

export const metadata = {
  title: "Learner Agreement, Image & Promotional Consent | Lochan Jangid",
  description:
    "Clear agreement explaining optional email promotional consent, profile image usage, shareable learner profiles, data storage, and withdrawal rights.",
};

export default function TermsPage() {
  const profile = getProfile();
  const email = `${profile.contact.emailUser}@${profile.contact.emailDomain}`;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader />

      <main>
        <section className="border-b border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-4xl px-6 py-12 md:py-16">
            <Link
              href="/profile"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
            >
              <span aria-hidden="true">←</span>
              <span>Back to profile</span>
            </Link>
            <p className="mt-5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-rose-600">
              Learner Agreement &amp; Consent
            </p>
            <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Terms, Image &amp; Promotional Consent Policy
            </h1>
            <p className="mt-3 text-sm text-slate-600">
              Last updated: December 2026 · Operated by {profile.name} (
              {profile.location})
            </p>
          </div>
        </section>

        <article className="mx-auto max-w-4xl space-y-10 px-6 py-12 text-sm leading-relaxed text-slate-700 md:py-16">
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-slate-900">
              1. Optional Promotional Email Consent
            </h2>
            <p>
              Providing your email address and checking the{" "}
              <strong>Email &amp; Promotional Updates</strong> box on your{" "}
              <Link
                href="/profile"
                className="font-semibold text-rose-600 underline underline-offset-4"
              >
                Profile page
              </Link>{" "}
              is completely optional. Only when you explicitly opt in may{" "}
              {profile.name} use your email address to send:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>New ML &amp; Deep Learning lecture and playlist releases</li>
              <li>Colab notebook, interactive lab, and test updates</li>
              <li>
                Promotional announcements, workshops, or future course launches
                from {profile.name}
              </li>
            </ul>
            <p>
              Your email is never sold to third-party advertisers and is never
              included in public shareable profile links. You may withdraw
              consent anytime by unchecking the box on your profile or emailing{" "}
              <a
                href={`mailto:${email}`}
                className="font-semibold text-slate-900 underline underline-offset-4"
              >
                {email}
              </a>
              .
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-slate-900">
              2. Profile Photo &amp; Promotional Image Consent
            </h2>
            <p>
              Uploading a profile photo is optional. When you upload a photo, it
              is resized in your browser to a compact 256×256 image so it can
              render inside the circular seal on your personal certificate and
              PNG downloads.
            </p>
            <p>
              If you explicitly check the{" "}
              <strong>Profile Image &amp; Showcase Permission</strong> box, you
              grant {profile.name} a non-exclusive, revocable permission to
              display your name, uploaded profile photo, earned standing, and
              achievements in:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Your downloadable academic certificate and public profile</li>
              <li>
                Featured learner spotlights, community showcases, or promotional
                highlights for this curriculum on YouTube, LinkedIn, X, or this
                website
              </li>
            </ul>
            <p>
              You retain full ownership of your photo. You can revoke this
              permission or remove your photo at any time from your{" "}
              <Link
                href="/profile"
                className="font-semibold text-rose-600 underline underline-offset-4"
              >
                Profile page
              </Link>
              , or request removal from any featured post by emailing{" "}
              <a
                href={`mailto:${email}`}
                className="font-semibold text-slate-900 underline underline-offset-4"
              >
                {email}
              </a>
              .
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-slate-900">
              3. Public Shareable Profile Links
            </h2>
            <p>
              When you copy your shareable profile link (
              <code>/profile?view=…</code>), the link encodes a snapshot of your
              display name, optional headline, level rank, mastery
              percentage, syllabus/assessment counts, earned badges, and
              Record ID. Anyone with that link can view that public snapshot.
              Your private email address and consent preferences are never
              embedded in share links.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-slate-900">
              4. Self-Tracked Curriculum Records
            </h2>
            <p>
              Levels (<em>Explorer</em> through <em>Master</em>), honors,
              and certificates reflect self-tracked completion of lectures and
              concept-check assessments on this site. They are personal learning
              milestones—not accredited university degrees, licenses, or
              proctored third-party certifications.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-slate-900">
              5. Storage, Deletion &amp; Contact
            </h2>
            <p>
              Progress and profile settings are saved in your browser&apos;s{" "}
              <code>localStorage</code>. If you choose to sign in with Google,
              your progress, profile, and consent timestamps are synced to
              Firebase Firestore so they persist across devices. For data
              questions, removal, or withdrawal requests, contact{" "}
              <a
                href={`mailto:${email}`}
                className="font-semibold text-slate-900 underline underline-offset-4"
              >
                {email}
              </a>
              .
            </p>
          </section>
        </article>
      </main>

      <SiteFooter profile={profile} />
    </div>
  );
}
