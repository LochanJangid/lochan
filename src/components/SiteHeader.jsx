"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useProgress } from "./ProgressProvider";
import { computeLevelState } from "../lib/levels";

const PREFETCH_ROUTES = [
  "/",
  "/lab",
  "/concept-check",
  "/discussions",
  "/recruiters",
  "/profile",
  "/verify",
];

const NAV_ITEMS = [
  { label: "Playlists", href: "/#playlists" },
  { label: "Lectures", href: "/#lectures" },
  { label: "Interactive Lab", href: "/lab", isRoute: true },
  { label: "Test", href: "/concept-check", isRoute: true },
  { label: "Discussions", href: "/discussions", isRoute: true },
  { label: "See me", href: "/recruiters", isRoute: true },
];

function UserIcon() {
  return (
    <svg
      className="h-4 w-4 text-slate-700"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.83z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.27a12 12 0 0 0 0 10.8l4.01-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.6l4.01 3.1C6.23 6.86 8.88 4.75 12 4.75z"
      />
    </svg>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const {
    progress,
    user,
    syncStatus,
    isFirebaseConfigured,
    loginWithGoogle,
    logout,
  } = useProgress();

  const label = user?.displayName?.split(" ")[0] || user?.email?.split("@")[0];
  const avatarUrl = progress?.profile?.photoDataUrl || user?.photoURL || "";
  const levelState = useMemo(
    () => computeLevelState(progress, user),
    [progress, user]
  );
  const nameColor = levelState.currentLevel.nameColor;

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Idle-prefetch primary routes for instant Next.js client navigation
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const run = () => {
      PREFETCH_ROUTES.forEach((route) => {
        if (route !== pathname) {
          try {
            router.prefetch(route);
          } catch {
            // ignore prefetch errors
          }
        }
      });
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(run, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(run, 300);
    return () => clearTimeout(timer);
  }, [router, pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  function isActiveRoute(href) {
    if (!pathname) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-6">
        <Link
          href="/"
          className="text-xl font-black tracking-tight text-slate-900 transition hover:text-rose-600"
        >
          Lochan
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-5 whitespace-nowrap md:flex lg:gap-7">
          {NAV_ITEMS.map((item) => {
            const active = item.isRoute && isActiveRoute(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                aria-current={active ? "page" : undefined}
                className={`text-sm transition hover:text-rose-600 ${
                  active
                    ? "font-semibold text-rose-600"
                    : "font-medium text-slate-600"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/concept-check"
            className={`inline-flex items-center rounded-lg border px-2.5 py-1.5 text-xs font-semibold md:hidden ${
              isActiveRoute("/concept-check")
                ? "border-rose-400 bg-rose-100 text-rose-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            Test
          </Link>
          <Link
            href="/lab"
            className={`inline-flex items-center rounded-lg border px-2.5 py-1.5 text-xs font-semibold md:hidden ${
              isActiveRoute("/lab")
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-slate-50 text-slate-700"
            }`}
          >
            Lab
          </Link>

          {user ? (
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 py-1 pl-2.5 pr-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  syncStatus === "syncing"
                    ? "bg-amber-500"
                    : syncStatus === "error"
                      ? "bg-rose-500"
                      : "bg-emerald-500"
                }`}
                title={user.email || "Signed in"}
                aria-hidden="true"
              />
              <span
                className="hidden max-w-[100px] truncate text-xs font-semibold sm:inline"
                style={{ color: nameColor }}
                title={`${user.email || ""} · ${levelState.currentLevel.name}`}
              >
                {label}
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-md px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-white hover:text-rose-600"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={loginWithGoogle}
              disabled={!isFirebaseConfigured}
              title={
                isFirebaseConfigured
                  ? "Sign in with Google to sync test scores & chapter ticks"
                  : "Add Firebase keys in .env.local to enable Google sign-in"
              }
              className="hidden items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 transition hover:border-slate-900 disabled:cursor-not-allowed disabled:opacity-50 sm:inline-flex sm:text-sm"
            >
              <GoogleIcon />
              <span>Sign in</span>
            </button>
          )}

          <Link
            href="/#playlists"
            prefetch={true}
            className="btn-primary hidden items-center rounded-lg px-4 py-2 text-xs font-semibold sm:inline-flex sm:text-sm"
          >
            Start Learning
          </Link>

          <Link
            href="/profile"
            aria-label="Profile"
            title="Profile"
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border transition hover:border-slate-900 hover:bg-white ${
              isActiveRoute("/profile")
                ? "border-rose-500 bg-rose-50"
                : "border-slate-300 bg-slate-50"
            }`}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Profile"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <UserIcon />
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition hover:border-slate-900 hover:text-slate-900 md:hidden"
          >
            {menuOpen ? (
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            ) : (
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile"
          className="border-t border-slate-200 bg-white px-6 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = item.isRoute && isActiveRoute(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-lg px-3 py-2.5 text-sm transition ${
                    active
                      ? "bg-rose-50 font-semibold text-rose-700"
                      : "font-medium text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/verify"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Verify Certificate
            </Link>
            <Link
              href="/profile"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Profile
            </Link>
          </div>

          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
            {!user && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  loginWithGoogle();
                }}
                disabled={!isFirebaseConfigured}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 disabled:opacity-50"
              >
                <GoogleIcon />
                <span>Sign in with Google</span>
              </button>
            )}
            <Link
              href="/#playlists"
              prefetch={true}
              onClick={() => setMenuOpen(false)}
              className="btn-primary inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold"
            >
              Start Learning
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
