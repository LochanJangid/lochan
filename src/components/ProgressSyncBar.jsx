"use client";

import { useRef, useState } from "react";
import { useProgress } from "./ProgressProvider";

export default function ProgressSyncBar({ compact = false }) {
  const {
    progress,
    user,
    syncStatus,
    authError,
    isFirebaseConfigured,
    exportBackup,
    importBackup,
    loginWithGoogle,
    logout,
  } = useProgress();

  const fileRef = useRef(null);
  const [notice, setNotice] = useState("");
  const [showSetupHint, setShowSetupHint] = useState(false);

  const chapterCount = progress.checkedChapters.length;
  const examCount = Object.keys(progress.bestScores).length;

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importBackup(text);
      setNotice("Backup merged cleanly — nothing lost.");
      setTimeout(() => setNotice(""), 3000);
    } catch {
      setNotice("Could not read that JSON backup file.");
      setTimeout(() => setNotice(""), 3000);
    } finally {
      e.target.value = "";
    }
  }

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-slate-50 ${
        compact ? "p-4" : "p-5"
      }`}
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex h-2 w-2 rounded-full ${
                syncStatus === "synced"
                  ? "bg-emerald-500"
                  : syncStatus === "syncing"
                    ? "bg-amber-500"
                    : syncStatus === "error"
                      ? "bg-rose-500"
                      : "bg-slate-400"
              }`}
              aria-hidden="true"
            />
            <span className="text-xs font-bold text-slate-900">
              {user
                ? syncStatus === "syncing"
                  ? "Syncing to Google..."
                  : syncStatus === "error"
                    ? "Saved locally (cloud sync error)"
                    : "Saved in browser & Google"
                : "Saved permanently in this browser"}
            </span>
            <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600 ring-1 ring-slate-200">
              {chapterCount} ticks · {examCount} tests scored
            </span>
          </div>

          <p className="text-xs text-slate-600">
            {user ? (
              <>
                Signed in as{" "}
                <strong className="text-slate-900">{user.email}</strong>. Your
                test scores and chapter ticks stay backed up across devices.
              </>
            ) : (
              "Your chapter ticks and test history persist automatically in localStorage. Optionally sign in with Google (Gmail) to sync across devices."
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportBackup}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-900"
          >
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-900"
          >
            Import
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          {user ? (
            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-900 transition hover:border-rose-400 hover:text-rose-700"
            >
              Sign out
            </button>
          ) : isFirebaseConfigured ? (
            <button
              type="button"
              onClick={loginWithGoogle}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-900 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-900 shadow-sm transition hover:bg-slate-900 hover:text-white"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" aria-hidden="true">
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
              <span>Save with Google</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowSetupHint((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900"
            >
              <span>Save with Google (Gmail)</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <p className="mt-3 text-xs font-semibold text-emerald-700">{notice}</p>
      )}

      {authError && (
        <p className="mt-3 text-xs font-medium text-rose-700">{authError}</p>
      )}

      {showSetupHint && !isFirebaseConfigured && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
          <p className="font-semibold">
            Google sign-in is wired and ready — add your free Firebase web keys to{" "}
            <code className="rounded bg-white px-1 py-0.5">.env.local</code> to
            enable live Gmail sync:
          </p>
          <p className="mt-1 font-mono text-[11px] text-amber-900">
            NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
            NEXT_PUBLIC_FIREBASE_PROJECT_ID, NEXT_PUBLIC_FIREBASE_APP_ID
          </p>
          <p className="mt-1 text-amber-800">
            Until then, your ticks and test scores are still saved permanently in
            this browser and can be backed up via Export/Import JSON.
          </p>
        </div>
      )}
    </div>
  );
}
