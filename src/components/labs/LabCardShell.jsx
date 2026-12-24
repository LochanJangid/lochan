export default function LabCardShell({
  lectureTag,
  title,
  timestampLabel,
  watchUrl,
  howTaught,
  children,
}) {
  return (
    <article className="notebook-card overflow-hidden rounded-2xl">
      <div className="border-b border-slate-200 bg-slate-50 px-6 py-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
            {lectureTag}
          </span>
          {watchUrl && (
            <a
              href={watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1 font-mono text-[11px] font-medium text-slate-900 transition hover:border-slate-900"
            >
              <span>Watch at {timestampLabel}</span>
              <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>

        <h3 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          {title}
        </h3>

        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4b5563]">
          <span className="font-semibold text-[#111827]">How I taught it: </span>
          {howTaught}
        </p>
      </div>

      <div className="p-6 sm:p-8">{children}</div>
    </article>
  );
}
