import SiteHeader from "../../components/SiteHeader";

export default function VerifyLoading() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader />
      <main className="mx-auto max-w-4xl space-y-6 px-6 py-12">
        <div className="h-10 w-1/2 animate-pulse rounded bg-slate-200" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
      </main>
    </div>
  );
}
