import SiteHeader from "../../components/SiteHeader";

export default function DiscussionsLoading() {
  return (
    <div className="min-h-screen bg-[#f3f7f7] text-slate-900">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-10">
        <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-3">
            <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
          <div className="space-y-3 lg:col-span-9">
            <div className="h-12 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        </div>
      </main>
    </div>
  );
}
