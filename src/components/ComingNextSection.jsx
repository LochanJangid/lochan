import Link from "next/link";

export default function ComingNextSection({ items }) {
  if (!items?.length) return null;

  return (
    <section
      id="roadmap"
      aria-label="Coming Next"
      className="border-t border-slate-200 bg-slate-50"
    >
      <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
              In Development
            </p>
            <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">
              Coming next
            </h2>
            <p className="mt-2 max-w-xl text-sm text-slate-600 sm:text-base">
              New from-scratch lectures currently being prepared for the{" "}
              <Link
                href="/playlists/ml-and-dl"
                className="font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 hover:text-rose-600"
              >
                ML &amp; DL
              </Link>{" "}
              playlist.
            </p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {items.map((item, idx) => (
            <div
              key={item.slug}
              className="flex flex-col justify-between rounded-2xl border border-dashed border-slate-300 bg-white p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="rounded-md bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-600">
                    Coming soon
                  </span>
                  <span className="font-mono text-slate-400">
                    0{idx + 1} · {item.playlistTitle}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.summary}
                </p>
              </div>
              <Link
                href={`/playlists/${item.playlistSlug}`}
                className="mt-5 text-xs font-semibold text-slate-500 transition hover:text-rose-600"
              >
                Track in {item.playlistTitle} →
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
