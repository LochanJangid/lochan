import SiteHeader from "../../components/SiteHeader";

export default function ProfileLoading() {
  return (
    <div className="min-h-screen bg-[#f3f7f7] text-slate-900">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white lg:col-span-4" />
          <div className="space-y-5 lg:col-span-8">
            <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        </div>
      </main>
    </div>
  );
}
