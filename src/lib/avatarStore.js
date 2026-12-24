import fs from "fs/promises";
import path from "path";
import {
  FirestoreRestError,
  firestoreGetDoc,
  firestoreSetDoc,
  getFirebaseServerConfig,
  isFirestoreDisabledByEnv,
  isFirestoreTemporarilySkipped,
  markFirestoreHealthy,
  markFirestoreUnavailable,
} from "./firebaseFirestoreRest";

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,100}$/;
const MAX_DATA_URL_LEN = 260000;
const DATA_URL_RE = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/;

function getLocalAvatarPath() {
  const dir =
    process.env.DISCUSSIONS_DATA_DIR ||
    (process.env.VERCEL ? "/tmp/lochan-discussions" : path.join(process.cwd(), "data"));
  return path.join(dir, "avatars.json");
}

export function sanitizeAvatarId(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  return SAFE_ID_RE.test(trimmed) ? trimmed : "";
}

export function parseAvatarDataUrl(raw) {
  if (typeof raw !== "string" || raw.length > MAX_DATA_URL_LEN) return null;
  const match = DATA_URL_RE.exec(raw.trim());
  if (!match) return null;
  const mime = match[1] === "image/jpg" ? "image/jpeg" : match[1];
  return {
    dataUrl: raw.trim(),
    mime,
    base64: match[2],
  };
}

async function readLocalAvatars() {
  try {
    const raw = await fs.readFile(getLocalAvatarPath(), "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (err) {
    if (err?.code === "ENOENT") return {};
    throw err;
  }
}

async function writeLocalAvatars(map) {
  const filePath = getLocalAvatarPath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(map, null, 2), "utf8");
  await fs.rename(tmpPath, filePath);
}

function shouldTryFirestore() {
  const cfg = getFirebaseServerConfig();
  return (
    cfg.configured &&
    !isFirestoreDisabledByEnv() &&
    !isFirestoreTemporarilySkipped()
  );
}

export async function saveProfileAvatar(uidRaw, dataUrlRaw, { idToken } = {}) {
  const uid = sanitizeAvatarId(uidRaw);
  const parsed = parseAvatarDataUrl(dataUrlRaw);
  if (!uid || !parsed) return null;

  const updatedAtMs = Date.now();
  const payload = {
    dataUrl: parsed.dataUrl,
    mime: parsed.mime,
    updatedAtMs,
  };

  if (shouldTryFirestore()) {
    try {
      await firestoreSetDoc(`profile_avatars/${uid}`, payload, { idToken });
      markFirestoreHealthy();
      return {
        uid,
        updatedAtMs,
        avatarUrl: `/api/avatar/${uid}?v=${updatedAtMs}`,
        storage: "firestore",
      };
    } catch (err) {
      if (err instanceof FirestoreRestError || err?.name === "AbortError") {
        markFirestoreUnavailable(err);
      } else {
        throw err;
      }
    }
  }

  const map = await readLocalAvatars();
  map[uid] = payload;
  await writeLocalAvatars(map);
  return {
    uid,
    updatedAtMs,
    avatarUrl: `/api/avatar/${uid}?v=${updatedAtMs}`,
    storage: "local",
  };
}

export async function loadProfileAvatar(uidRaw) {
  const uid = sanitizeAvatarId(uidRaw);
  if (!uid) return null;

  if (shouldTryFirestore()) {
    try {
      const doc = await firestoreGetDoc(`profile_avatars/${uid}`);
      markFirestoreHealthy();
      if (doc?.dataUrl) {
        return parseAvatarDataUrl(doc.dataUrl);
      }
    } catch (err) {
      if (err instanceof FirestoreRestError || err?.name === "AbortError") {
        markFirestoreUnavailable(err);
      }
    }
  }

  try {
    const map = await readLocalAvatars();
    const entry = map[uid];
    if (entry?.dataUrl) {
      return parseAvatarDataUrl(entry.dataUrl);
    }
  } catch {
    // ignore read error
  }
  return null;
}
