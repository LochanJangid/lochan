import Link from "next/link";

const FOOTER_LINKS = [
  { label: "ML & DL", href: "/playlists/ml-and-dl" },
  { label: "just ai things", href: "/playlists/just-ai-things" },
  { label: "Interactive Lab", href: "/lab" },
  { label: "Test", href: "/concept-check" },
  { label: "Discussions", href: "/discussions" },
  { label: "Recruiters", href: "/recruiters" },
  { label: "Profile", href: "/profile" },
  { label: "Verify ID", href: "/verify" },
  { label: "Terms", href: "/terms" },
  { label: "Contact", href: "/#contact", isAnchor: true },
];

export default function SiteFooter({ profile }) {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-10 text-xs text-slate-600 sm:flex-row">
        <div className="text-center sm:text-left">
          <p className="font-bold text-slate-900">{profile.name}</p>
          <p className="mt-0.5 text-slate-500">{profile.tagline}</p>
        </div>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-medium"
        >
          {FOOTER_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              className="transition hover:text-slate-900"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <p className="text-slate-500">
          © 2026 {profile.name} · {profile.location}
        </p>
      </div>
    </footer>
  );
}
