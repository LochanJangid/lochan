import SiteHeader from "../../components/SiteHeader";

export default function RecruitersLoading() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader />
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-12">
        <div className="h-12 w-1/2 animate-pulse rounded bg-slate-200" />
        <div className="h-5 w-2/3 animate-pulse rounded bg-slate-100" />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
          <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
        </div>
      </main>
    </div>
  );
}
