import Image from "next/image";
import bannerImg from "../../assets/banner.png";

const PRINCIPLES = [
  {
    num: "01",
    title: "First principles or nothing",
    body: "Before touching nn.Linear or LangChain, I write the ugly manual version—solving 4x = 12, checking tensor shapes by hand, and building Naive RAG with TF-IDF on a Spider-Man text file.",
  },
  {
    num: "02",
    title: "Leave the bugs in",
    body: "Real intuition shows up when the model predicts 30,000 for a house price because I forgot to scale test inputs, or Matplotlib yells about .detach(). I keep those moments on camera and fix them from the docs.",
  },
  {
    num: "03",
    title: "Maths → self-taught code",
    body: "B.Sc. in Mathematics (Real Analysis, Abstract Algebra, PDEs) from the University of Kota, studied in Hindi medium. Self-taught Python, SQL, PyTorch, and full-stack engineering in Jaipur.",
  },
];

const FOCUS_TRACKS = [
  {
    label: "Foundations",
    items: "Real Analysis · Abstract Algebra · PDEs · Calculus",
  },
  {
    label: "Classical ML",
    items: "Regression · Classification · Boosting · Feature Scaling · EDA",
  },
  {
    label: "Deep Learning",
    items: "Manual Backprop · Autograd · Softmax · MLPs · Transformers",
  },
  {
    label: "ML Systems",
    items: "RAG · FAISS · FastAPI · Docker · SQL",
  },
];

export default function AboutSection({
  profile,
  eyebrow = "Your Instructor",
  heading = "How I learn & why I teach",
}) {
  return (
    <section
      id="about"
      aria-label="About Lochan Jangid"
      className="border-y border-slate-200 bg-slate-50"
    >
      <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
              {eyebrow}
            </p>
            <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {heading}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#555966] sm:text-base">
              I&apos;m currently an independent{" "}
              <span className="font-semibold text-[#171923]">
                AI/ML Educator &amp; Content Creator
              </span>{" "}
              based in {profile.location} (previously an AI/ML Intern at{" "}
              <span className="font-semibold text-[#171923]">
                REGex Software Services
              </span>
              ). I make unhurried, honest lectures because I still remember how
              confusing black-box tutorials felt when I was starting out from a
              non-CS background.
            </p>

            <blockquote className="font-editorial mt-6 border-l-2 border-[#b91c1c] pl-4 text-base italic leading-relaxed text-[#111827]">
              &ldquo;I learn by building things from scratch, then teach them
              the way I wish they had been explained to me.&rdquo;
            </blockquote>

            <div className="mt-8 overflow-hidden rounded-2xl border border-[#171923]/12 bg-white shadow-sm">
              <div className="relative aspect-[16/5] w-full overflow-hidden">
                <Image
                  src={bannerImg}
                  alt="Lochan Jangid channel banner featuring neural networks, a loss landscape, Spider-Man, and Transformers"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <p className="border-t border-[#171923]/8 px-3.5 py-2 font-mono text-[10px] text-[#555966]">
                channel banner — math, code, Spider-Man &amp; Transformers
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-8 lg:col-span-7">
            <div className="grid grid-cols-1 gap-4">
              {PRINCIPLES.map((item) => (
                <div
                  key={item.num}
                  className="notebook-card rounded-2xl p-5 sm:p-6"
                >
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs font-bold text-red-600">
                      {item.num}
                    </span>
                    <h3 className="text-base font-bold text-[#171923]">
                      {item.title}
                    </h3>
                  </div>
                  <p className="mt-2 pl-7 text-sm leading-relaxed text-[#555966]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FOCUS_TRACKS.map((track) => (
                <div
                  key={track.label}
                  className="rounded-2xl border border-[#171923]/10 bg-white/75 px-4 py-3"
                >
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#171923]">
                    {track.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#555966]">
                    {track.items}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {profile.writing?.length > 0 && (
          <div className="mt-14 border-t border-[#171923]/10 pt-10">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#555966]">
              Writing &amp; companion clips
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              {profile.writing.map((item) => (
                <a
                  key={item.url}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="notebook-card notebook-card-hover flex flex-col justify-between rounded-2xl p-5"
                >
                  <div>
                    <span className="font-mono text-[11px] font-semibold text-red-600">
                      {item.platform}
                    </span>
                    <h3 className="mt-1.5 text-sm font-bold leading-snug text-[#171923]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#555966]">
                      {item.subtitle}
                    </p>
                  </div>
                  <span className="mt-4 text-xs font-semibold text-[#171923]">
                    Read / watch ↗
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
