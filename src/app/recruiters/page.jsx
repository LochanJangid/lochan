import Image from "next/image";
import Link from "next/link";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";
import WorkSection from "../../components/WorkSection";
import AboutSection from "../../components/AboutSection";
import ContactSection from "../../components/ContactSection";
import { getProfile, getProjects } from "../../lib/profiles";
import meImg from "../../../assets/me.png";

export const metadata = {
  title: "Lochan Jangid — Recruiter Profile & Proof of Work",
  description:
    "Recruiter overview for Lochan Jangid, Machine Learning Engineer & Educator. Education, current work, open-source projects, technical stack, writing, and direct contact.",
};

const SKILL_GROUPS = [
  {
    label: "Foundations & Math",
    items: ["Real Analysis", "Abstract Algebra", "PDEs", "Calculus", "Linear Algebra"],
  },
  {
    label: "Classical ML",
    items: ["Regression", "Classification", "Boosting", "Feature Scaling", "Scikit-Learn", "EDA"],
  },
  {
    label: "Deep Learning",
    items: ["PyTorch", "NumPy", "Manual Backprop", "Autograd", "Softmax", "MLPs", "Transformers"],
  },
  {
    label: "ML Systems & Web",
    items: ["RAG", "FAISS", "SQLite", "SQL", "FastAPI", "Docker"],
  },
];

export default function RecruitersPage() {
  const profile = getProfile();
  const projects = getProjects();
  const email = `${profile.contact.emailUser}@${profile.contact.emailDomain}`;
  const liveProjectsCount = projects.filter((p) => Boolean(p.liveUrl)).length;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader />

      <main>
        {/* Recruiter Snapshot Hero */}
        <section className="border-b border-slate-200 bg-gradient-to-b from-slate-50 to-white">
          <div className="mx-auto max-w-6xl px-6 pb-14 pt-12 md:pb-16 md:pt-16">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
            >
              <span aria-hidden="true">←</span>
              <span>Back to home</span>
            </Link>

            <div className="mt-6 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
                    For Recruiters &amp; Hiring Managers
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                    Open to ML / AI Engineering Roles
                  </span>
                </div>

                <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">
                  {profile.name}
                </h1>
                <p className="mt-2 text-lg font-semibold text-rose-600">
                  {profile.role}
                </p>

                <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                  {profile.bio} Currently an independent{" "}
                  <span className="font-semibold text-slate-900">
                    AI/ML Educator &amp; Content Creator
                  </span>{" "}
                  in {profile.location} (not currently employed full-time;
                  previously AI/ML Intern at REGex Software Services).
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <a
                    href={`mailto:${email}`}
                    className="btn-primary inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold"
                  >
                    <span>Email me</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                  <a
                    href={profile.linkedin.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ink-button inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:border-slate-900"
                  >
                    <span>LinkedIn</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                  <a
                    href={profile.github.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ink-button inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:border-slate-900"
                  >
                    <span>GitHub</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </div>

              <div className="flex justify-center lg:col-span-5 lg:justify-end">
                <figure className="w-full max-w-[320px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/60">
                  <div className="bg-[#fdfcf7]">
                    <Image
                      src={meImg}
                      alt={`${profile.name}, ${profile.role}`}
                      priority
                      className="h-auto w-full object-cover"
                    />
                  </div>
                  <figcaption className="border-t border-slate-200 px-5 py-4">
                    <p className="text-sm font-bold text-slate-900">
                      {profile.location}
                    </p>
                  </figcaption>
                </figure>
              </div>
            </div>

            {/* Quick Recruiter Facts */}
            <dl className="mt-12 grid grid-cols-2 gap-6 rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-sm sm:grid-cols-4">
              <div>
                <dt className="text-[11px] font-medium text-slate-500">
                  Current Status
                </dt>
                <dd className="mt-0.5 text-base font-bold text-slate-900">
                  Independent · Open to Roles
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-500">
                  Open-Source Code
                </dt>
                <dd className="mt-0.5 text-base font-bold text-slate-900">
                  {profile.github.publicRepos} public repos
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-500">
                  Deployed Apps
                </dt>
                <dd className="mt-0.5 text-base font-bold text-slate-900">
                  {liveProjectsCount} live featured
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-500">
                  Public Teaching
                </dt>
                <dd className="mt-0.5 text-base font-bold text-slate-900">
                  {profile.youtube.lectureCount} lectures ·{" "}
                  {profile.youtube.totalDurationLabel}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Experience Timeline */}
        <section
          id="experience"
          aria-label="Experience"
          className="mx-auto max-w-6xl px-6 pt-14 md:pt-16"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
            Experience
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Current status &amp; past work
          </h2>

          <div className="mt-6 space-y-5">
            {profile.experience.map((item) => (
              <article
                key={`${item.company}-${item.role}`}
                className="notebook-card rounded-2xl p-6 sm:p-7"
              >
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">
                        {item.role}
                      </h3>
                      {item.isCurrent && (
                        <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          Present
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm font-medium text-slate-700">
                      {item.company} · {item.employmentType}
                    </p>
                  </div>

                  <div className="text-xs text-slate-500 sm:text-right">
                    <p className="font-mono font-medium text-slate-700">
                      {item.period}
                    </p>
                    <p className="mt-0.5">{item.location}</p>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-600">
                  {item.summary}
                </p>

                <ul className="mt-4 space-y-2 text-sm text-slate-700">
                  {item.highlights.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5">
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500"
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap gap-1.5">
                    {item.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                  {item.link && (
                    <a
                      href={item.link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-rose-600 transition hover:text-rose-700"
                    >
                      {item.link.label} ↗
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Core Technical Stack */}
        <section
          aria-label="Technical Skills"
          className="mx-auto max-w-6xl px-6 pb-4 pt-14 md:pt-16"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
            Technical Stack
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            What I build with
          </h2>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SKILL_GROUPS.map((group) => (
              <div
                key={group.label}
                className="notebook-card rounded-2xl p-5"
              >
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-900">
                  {group.label}
                </h3>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {group.items.map((item) => (
                    <li
                      key={item}
                      className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] font-medium text-slate-700"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Public Proof of Work */}
        <WorkSection projects={projects} github={profile.github} />

        {/* Background, Principles & Writing */}
        <AboutSection
          profile={profile}
          eyebrow="Background & Writing"
          heading="How I think, learn & ship"
        />

        {/* Direct Contact */}
        <ContactSection profile={profile} />
      </main>

      <SiteFooter profile={profile} />
    </div>
  );
}
