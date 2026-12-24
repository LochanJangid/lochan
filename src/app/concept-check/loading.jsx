import SiteHeader from "../../components/SiteHeader";

export default function ConceptCheckLoading() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader />
      <main>
        <div className="border-b border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-6xl space-y-4 px-6 py-12 md:py-16">
            <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
            <div className="h-12 w-1/2 animate-pulse rounded bg-slate-200" />
            <div className="h-5 w-2/3 animate-pulse rounded bg-slate-200" />
          </div>
        </div>
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 px-6 py-12 md:grid-cols-3">
          <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
          <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
          <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
        </div>
      </main>
    </div>
  );
}
