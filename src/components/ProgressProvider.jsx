"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ATTEMPTS_KEY,
  BEST_SCORES_KEY,
  CHAPTERS_KEY,
  PROFILE_KEY,
  SYNC_EVENT,
  emptyProgress,
  mergeProgress,
  normalizeLearnerProfile,
  parseImportedProgress,
  readLocalProgress,
  serializeProgress,
  writeLocalProgress,
} from "../lib/progressStore";
import {
  isFirebaseConfigured,
  loadCloudProgress,
  saveCloudProgress,
  signInWithGoogle,
  signOutUser,
  subscribeAuthState,
} from "../lib/firebaseClient";

const ProgressContext = createContext(null);

export function ProgressProvider({ children }) {
  const [progress, setProgress] = useState(emptyProgress);
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState("local"); // local | syncing | synced | error
  const [authError, setAuthError] = useState("");
  const userRef = useRef(null);
  const progressRef = useRef(emptyProgress());
  const cloudTimerRef = useRef(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    return () => {
      if (cloudTimerRef.current) clearTimeout(cloudTimerRef.current);
    };
  }, []);

  // Initial localStorage hydration + cross-tab sync
  useEffect(() => {
    const initial = readLocalProgress();
    progressRef.current = initial;
    setProgress(initial);
    setHydrated(true);

    function onStorage(e) {
      if (
        e.key === CHAPTERS_KEY ||
        e.key === BEST_SCORES_KEY ||
        e.key === ATTEMPTS_KEY ||
        e.key === PROFILE_KEY
      ) {
        const next = readLocalProgress();
        progressRef.current = next;
        setProgress(next);
      }
    }

    function onLocalEvent(e) {
      if (e.detail) {
        progressRef.current = e.detail;
        setProgress(e.detail);
      }
    }

    window.addEventListener("storage", onStorage);
    window.addEventListener(SYNC_EVENT, onLocalEvent);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(SYNC_EVENT, onLocalEvent);
    };
  }, []);

  // Subscribe to Google Auth and auto-merge cloud + local progress
  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    const unsub = subscribeAuthState(async (nextUser) => {
      setUser(nextUser);
      setAuthError("");
      if (!nextUser) {
        setSyncStatus("local");
        return;
      }
      setSyncStatus("syncing");
      try {
        const local = readLocalProgress();
        const cloud = await loadCloudProgress(nextUser.uid);
        const merged = mergeProgress(local, cloud);
        writeLocalProgress(merged);
        setProgress(merged);
        await saveCloudProgress(nextUser.uid, merged);
        setSyncStatus("synced");
      } catch (err) {
        setSyncStatus("error");
        setAuthError(err?.message || "Could not sync with Google cloud.");
      }
    });
    return unsub;
  }, []);

  const scheduleCloudSync = useCallback((next) => {
    const activeUser = userRef.current;
    if (!activeUser || !isFirebaseConfigured) return;
    if (cloudTimerRef.current) clearTimeout(cloudTimerRef.current);
    setSyncStatus("syncing");
    cloudTimerRef.current = setTimeout(async () => {
      try {
        await saveCloudProgress(activeUser.uid, next);
        setSyncStatus("synced");
        setAuthError("");
      } catch (err) {
        setSyncStatus("error");
        setAuthError(err?.message || "Saved locally, cloud sync failed.");
      }
    }, 450);
  }, []);

  const persist = useCallback(
    (next, { immediateCloud = false } = {}) => {
      progressRef.current = next;
      // Update React state synchronously for instant UI response
      setProgress(next);
      // Persist locally without blocking event feedback
      writeLocalProgress(next);

      if (immediateCloud) {
        const activeUser = userRef.current;
        if (activeUser && isFirebaseConfigured) {
          if (cloudTimerRef.current) clearTimeout(cloudTimerRef.current);
          setSyncStatus("syncing");
          return saveCloudProgress(activeUser.uid, next)
            .then(() => {
              setSyncStatus("synced");
              setAuthError("");
            })
            .catch((err) => {
              setSyncStatus("error");
              setAuthError(err?.message || "Saved locally, cloud sync failed.");
            });
        }
        return Promise.resolve();
      }
      scheduleCloudSync(next);
      return Promise.resolve();
    },
    [scheduleCloudSync]
  );

  const toggleChapter = useCallback(
    (key) => {
      const current = progressRef.current;
      const exists = current.checkedChapters.includes(key);
      const checkedChapters = exists
        ? current.checkedChapters.filter((k) => k !== key)
        : [...current.checkedChapters, key];
      persist({ ...current, checkedChapters });
    },
    [persist]
  );

  const setChaptersChecked = useCallback(
    (keys, checked) => {
      if (!Array.isArray(keys) || keys.length === 0) return;
      const current = progressRef.current;
      const keySet = new Set(keys);
      const checkedChapters = checked
        ? Array.from(new Set([...current.checkedChapters, ...keys]))
        : current.checkedChapters.filter((k) => !keySet.has(k));
      persist({ ...current, checkedChapters });
    },
    [persist]
  );

  const recordExamAttempt = useCallback(
    ({
      examSlug,
      examTitle,
      scorePct,
      rawScorePct,
      penaltyPct,
      tabSwitches,
      fsExits,
      correct,
      total,
      elapsedSec,
      missedIds,
      isRetake,
    }) => {
      const current = progressRef.current;
      const bestScores = { ...current.bestScores };
      if (!isRetake) {
        const prev = bestScores[examSlug];
        if (prev === undefined || scorePct > prev) {
          bestScores[examSlug] = scorePct;
        }
      }
      const attempt = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        examSlug,
        examTitle,
        scorePct,
        rawScorePct,
        penaltyPct,
        tabSwitches,
        fsExits,
        correct,
        total,
        elapsedSec,
        missedIds: missedIds || [],
        isRetake: Boolean(isRetake),
        createdAt: new Date().toISOString(),
      };
      const attempts = [attempt, ...current.attempts].slice(0, 50);
      persist({ ...current, bestScores, attempts }, { immediateCloud: false });
    },
    [persist]
  );

  const updateLearnerProfile = useCallback(
    async (patch) => {
      const activeUser = userRef.current;
      if (!activeUser) {
        return null;
      }
      const current = progressRef.current;
      const prev = current.profile;
      const now = new Date().toISOString();
      const mergedProfile = normalizeLearnerProfile({
        ...prev,
        ...patch,
        email: activeUser.email || prev.email || "",
        updatedAt: now,
      });
      if (
        mergedProfile.promoConsent !== prev.promoConsent ||
        mergedProfile.imageConsent !== prev.imageConsent
      ) {
        mergedProfile.consentAt =
          mergedProfile.promoConsent || mergedProfile.imageConsent ? now : null;
      }
      persist({ ...current, profile: mergedProfile });
      return mergedProfile;
    },
    [persist]
  );

  const exportBackup = useCallback(() => {
    const json = serializeProgress(readLocalProgress());
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lochan-ai-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const importBackup = useCallback(
    async (text) => {
      const incoming = parseImportedProgress(text);
      const merged = mergeProgress(readLocalProgress(), incoming);
      await persist(merged);
      return merged;
    },
    [persist]
  );

  const loginWithGoogle = useCallback(async () => {
    setAuthError("");
    try {
      await signInWithGoogle();
    } catch (err) {
      if (err?.code !== "auth/popup-closed-by-user") {
        setAuthError(err?.message || "Google sign-in failed.");
      }
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError("");
    await signOutUser();
    setSyncStatus("local");
  }, []);

  const contextValue = useMemo(
    () => ({
      progress,
      hydrated,
      user,
      syncStatus,
      authError,
      isFirebaseConfigured,
      toggleChapter,
      setChaptersChecked,
      recordExamAttempt,
      updateLearnerProfile,
      exportBackup,
      importBackup,
      loginWithGoogle,
      logout,
    }),
    [
      progress,
      hydrated,
      user,
      syncStatus,
      authError,
      toggleChapter,
      setChaptersChecked,
      recordExamAttempt,
      updateLearnerProfile,
      exportBackup,
      importBackup,
      loginWithGoogle,
      logout,
    ]
  );

  return (
    <ProgressContext.Provider value={contextValue}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error("useProgress must be used inside ProgressProvider");
  }
  return ctx;
}
