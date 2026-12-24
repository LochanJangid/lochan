import Image from "next/image";
import Link from "next/link";
import meImg from "../../assets/me.png";

const STATS = [
  { value: "2", label: "Structured Playlists" },
  { value: "3", label: "Full-Length Lectures" },
  { value: "4h 42m", label: "Free Runtime" },
  { value: "61", label: "Indexed Chapters" },
  { value: "4", label: "Colab Notebooks" },
  { value: "7", label: "Interactive Labs" },
];

export default function HeroSection({ profile }) {
  return (
    <section
      id="top"
      className="border-b border-slate-200 bg-gradient-to-b from-slate-50 to-white"
    >
      <div className="mx-auto max-w-6xl px-6 pb-12 pt-14 md:pb-16 md:pt-20">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-[3.5rem]">
              Master Neural Networks{" "}
              <span className="text-rose-600">From Scratch.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Deep, unhurried lectures covering classical ML, under-the-hood
              math, neural networks, and AI from scratch.
            </p>
            <p className="mt-3 max-w-xl border-l-2 border-rose-500 pl-3.5 text-sm leading-relaxed text-slate-600 sm:text-base">
              This is not a tutorial-hell channel, and I don&apos;t teach for
              hiring or landing jobs. It exists for one reason: to explain
              machine learning and deep learning. That&apos;s it.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/#playlists"
                prefetch={true}
                className="btn-primary inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold"
              >
                <span>Explore Playlists</span>
                <span aria-hidden="true">→</span>
              </Link>

              <Link
                href="/lab"
                className="ink-button inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-900 hover:border-slate-900"
              >
                <span>Open Interactive Lab</span>
              </Link>

              <Link
                href="/recruiters"
                className="ink-button inline-flex items-center gap-2 rounded-lg border border-slate-900 bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <span>See me</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span>✓ PyTorch &amp; NumPy from scratch</span>
              <span>✓ Primary papers cited</span>
              <span>✓ Real debugging kept on screen</span>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-5 lg:justify-end">
            <figure className="w-full max-w-[340px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/60">
              <div className="bg-[#fdfcf7]">
                <Image
                  src={meImg}
                  alt="Lochan Jangid, Machine Learning Engineer and Educator"
                  priority
                  className="h-auto w-full object-cover"
                />
              </div>
              <figcaption className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-4">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {profile.name}
                  </p>
                  <p className="text-xs text-slate-600">AI/ML Engineer &amp; Educator</p>
                </div>
                <a
                  href={profile.youtube.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-rose-50 hover:text-rose-600"
                >
                  YouTube ↗
                </a>
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Clean institutional metrics bar */}
        <dl className="mt-14 grid grid-cols-2 gap-6 rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-sm sm:grid-cols-3 lg:grid-cols-6">
          {STATS.map((stat) => (
            <div key={stat.label}>
              <dt className="text-[11px] font-medium text-slate-500">
                {stat.label}
              </dt>
              <dd className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
