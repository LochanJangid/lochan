import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  arrayUnion,
  serverTimestamp,
} from "firebase/firestore";
import { normalizeProgress } from "./progressStore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let cached = null;

function getServices() {
  if (typeof window === "undefined" || !isFirebaseConfigured) return null;
  if (cached) return cached;
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  cached = { app, auth, db, provider };
  return cached;
}

export async function signInWithGoogle() {
  const services = getServices();
  if (!services) {
    throw new Error("Google sign-in is not configured yet in .env.local.");
  }
  const result = await signInWithPopup(services.auth, services.provider);
  return result.user;
}

export async function signOutUser() {
  const services = getServices();
  if (!services) return;
  await signOut(services.auth);
}

export async function getCurrentIdToken() {
  const services = getServices();
  if (!services?.auth?.currentUser) return "";
  try {
    return await services.auth.currentUser.getIdToken();
  } catch {
    return "";
  }
}

export function subscribeAuthState(callback) {
  const services = getServices();
  if (!services) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(services.auth, callback);
}

export async function loadCloudProgress(uid) {
  const services = getServices();
  if (!services || !uid) return null;
  const ref = doc(services.db, "users", uid, "progress", "main");
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return normalizeProgress(snap.data());
}

export async function saveCloudProgress(uid, progress) {
  const services = getServices();
  if (!services || !uid) return;
  const clean = normalizeProgress(progress);
  const ref = doc(services.db, "users", uid, "progress", "main");
  await setDoc(
    ref,
    {
      ...clean,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

/**
 * Optional public non-PII certificate record lookup by Certificate ID (no email/consent stored).
 */
export async function savePublicCertificate(credentialId, record) {
  const services = getServices();
  if (!services || !credentialId) return false;
  try {
    const ref = doc(services.db, "certificates", credentialId);
    await setDoc(
      ref,
      {
        credentialId,
        displayName: String(record.displayName || "Scholar").slice(0, 60),
        headline: String(record.headline || "").slice(0, 120),
        photoUrl:
          typeof record.photoUrl === "string" &&
          (record.photoUrl.startsWith("https://") ||
            record.photoUrl.startsWith("/api/avatar/"))
            ? record.photoUrl.slice(0, 500)
            : "",
        levelId: String(record.levelId || "matriculated"),
        masteryScore: Number(record.masteryScore) || 0,
        chaptersDone: Number(record.chaptersDone) || 0,
        examsDone: Number(record.examsDone) || 0,
        bestExamScore: Number(record.bestExamScore) || 0,
        achievementIds: Array.isArray(record.achievementIds)
          ? record.achievementIds.slice(0, 20)
          : [],
        issuedDate: String(record.issuedDate || new Date().toISOString().slice(0, 10)),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch {
    // Gracefully skip if Firestore rules do not permit public certificates collection writes yet
    return false;
  }
}

export async function loadPublicCertificate(credentialId) {
  const services = getServices();
  if (!services || !credentialId) return null;
  try {
    const ref = doc(services.db, "certificates", credentialId);
    const snap = await getDoc(ref);
    return snap.exists() ? snap.data() : null;
  } catch {
    return null;
  }
}

export function subscribeDiscussions(onData, onFallback) {
  const services = getServices();
  if (!services) {
    onFallback?.("local");
    return () => {};
  }
  try {
    const q = query(
      collection(services.db, "discussions"),
      orderBy("createdAtMs", "desc"),
      limit(100)
    );
    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        onData(items);
      },
      () => {
        onFallback?.("local");
      }
    );
  } catch {
    onFallback?.("local");
    return () => {};
  }
}

export async function createCloudDiscussion(thread) {
  const services = getServices();
  if (!services || !thread?.id) return false;
  try {
    const ref = doc(services.db, "discussions", thread.id);
    await setDoc(
      ref,
      {
        ...thread,
        updatedAtMs: Date.now(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch {
    return false;
  }
}

export async function addCloudReply(threadSnapshot, reply) {
  const services = getServices();
  if (!services || !threadSnapshot?.id || !reply?.id) return false;
  try {
    const ref = doc(services.db, "discussions", threadSnapshot.id);
    await updateDoc(ref, {
      replies: arrayUnion(reply),
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch {
    // Doc may not exist yet (e.g. starter pinned thread) — upsert whole doc
    try {
      const ref = doc(services.db, "discussions", threadSnapshot.id);
      await setDoc(
        ref,
        {
          ...threadSnapshot,
          updatedAtMs: Date.now(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      return true;
    } catch {
      return false;
    }
  }
}

export async function updateCloudDiscussion(threadId, patch, fullFallback = null) {
  const services = getServices();
  if (!services || !threadId) return false;
  try {
    const ref = doc(services.db, "discussions", threadId);
    await updateDoc(ref, {
      ...patch,
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch {
    if (!fullFallback) return false;
    try {
      const ref = doc(services.db, "discussions", threadId);
      await setDoc(
        ref,
        {
          ...fullFallback,
          ...patch,
          updatedAtMs: Date.now(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      return true;
    } catch {
      return false;
    }
  }
}

export async function deleteCloudDiscussion(threadId) {
  const services = getServices();
  if (!services || !threadId) return false;
  try {
    const ref = doc(services.db, "discussions", threadId);
    await deleteDoc(ref);
    return true;
  } catch {
    return false;
  }
}
