/**
 * Lightweight Cloud Firestore REST client for Next.js App Router server routes (Vercel-safe, zero Admin SDK key required).
 * Uses NEXT_PUBLIC_FIREBASE_PROJECT_ID and NEXT_PUBLIC_FIREBASE_API_KEY, and optionally forwards a user's Firebase ID token.
 */

export function getFirebaseServerConfig() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "";
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "";
  return {
    projectId,
    apiKey,
    configured: Boolean(projectId && apiKey),
  };
}

export function isFirestoreDisabledByEnv() {
  return process.env.DISCUSSIONS_BACKEND === "local";
}

function getBaseUrl() {
  const { projectId } = getFirebaseServerConfig();
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents`;
}

function buildUrl(docPath, queryParams = {}) {
  const { apiKey } = getFirebaseServerConfig();
  const params = new URLSearchParams();
  if (apiKey) params.set("key", apiKey);
  for (const [k, v] of Object.entries(queryParams)) {
    if (v !== undefined && v !== null && v !== "") {
      params.set(k, String(v));
    }
  }
  const cleanPath = docPath ? `/${docPath.replace(/^\/+/, "")}` : "";
  const qs = params.toString();
  return `${getBaseUrl()}${cleanPath}${qs ? `?${qs}` : ""}`;
}

export function toFirestoreValue(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    if (Number.isInteger(value) && Number.isSafeInteger(value)) {
      return { integerValue: String(value) };
    }
    return { doubleValue: Number.isFinite(value) ? value : 0 };
  }
  if (typeof value === "string") return { stringValue: value };
  if (Array.isArray(value)) {
    return {
      arrayValue: {
        values: value.map(toFirestoreValue),
      },
    };
  }
  if (typeof value === "object") {
    const fields = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

export function fromFirestoreValue(fv) {
  if (!fv || typeof fv !== "object") return null;
  if ("nullValue" in fv) return null;
  if ("booleanValue" in fv) return Boolean(fv.booleanValue);
  if ("integerValue" in fv) return Number(fv.integerValue);
  if ("doubleValue" in fv) return Number(fv.doubleValue);
  if ("stringValue" in fv) return fv.stringValue;
  if ("timestampValue" in fv) return fv.timestampValue;
  if ("arrayValue" in fv) {
    return Array.isArray(fv.arrayValue?.values)
      ? fv.arrayValue.values.map(fromFirestoreValue)
      : [];
  }
  if ("mapValue" in fv) {
    const out = {};
    const fields = fv.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return null;
}

export function toFirestoreFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj || {})) {
    if (v !== undefined) {
      fields[k] = toFirestoreValue(v);
    }
  }
  return fields;
}

export function fromFirestoreDoc(doc) {
  if (!doc || typeof doc !== "object") return null;
  const parts = typeof doc.name === "string" ? doc.name.split("/") : [];
  const id = parts[parts.length - 1] || "";
  const data = {};
  for (const [k, v] of Object.entries(doc.fields || {})) {
    data[k] = fromFirestoreValue(v);
  }
  return { id, ...data };
}

export class FirestoreRestError extends Error {
  constructor(message, status = 500, code = "FIRESTORE_ERROR") {
    super(message);
    this.name = "FirestoreRestError";
    this.status = status;
    this.code = code;
  }
}

async function firestoreFetch(url, { method = "GET", body, idToken, timeoutMs = 4500 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (idToken) headers["Authorization"] = `Bearer ${idToken}`;

  try {
    const res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: controller.signal,
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok) {
      const msg = json?.error?.message || `Firestore HTTP ${res.status}`;
      const statusCode = json?.error?.status || "FIRESTORE_ERROR";
      throw new FirestoreRestError(msg, res.status, statusCode);
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}

export async function firestoreListCollection(collectionName, { pageSize = 300, idToken } = {}) {
  const docs = [];
  let pageToken = "";
  for (let i = 0; i < 10; i += 1) {
    const url = buildUrl(collectionName, {
      pageSize,
      pageToken: pageToken || undefined,
    });
    const data = await firestoreFetch(url, { idToken });
    if (Array.isArray(data?.documents)) {
      for (const doc of data.documents) {
        const parsed = fromFirestoreDoc(doc);
        if (parsed) docs.push(parsed);
      }
    }
    if (!data?.nextPageToken) break;
    pageToken = data.nextPageToken;
  }
  return docs;
}

export async function firestoreGetDoc(docPath, { idToken } = {}) {
  try {
    const url = buildUrl(docPath);
    const data = await firestoreFetch(url, { idToken });
    return fromFirestoreDoc(data);
  } catch (err) {
    if (err instanceof FirestoreRestError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function firestoreSetDoc(docPath, dataObj, { idToken } = {}) {
  const url = buildUrl(docPath);
  const res = await firestoreFetch(url, {
    method: "PATCH",
    body: { fields: toFirestoreFields(dataObj) },
    idToken,
  });
  return fromFirestoreDoc(res);
}

export async function firestoreDeleteDoc(docPath, { idToken } = {}) {
  const url = buildUrl(docPath);
  await firestoreFetch(url, { method: "DELETE", idToken });
  return true;
}

/**
 * Brief negative cache when Firestore returns 403 ACCESS_DENIED so local dev stays instant
 * without hammering an un-enabled Firestore project on every request.
 */
let unavailableUntilMs = 0;
let lastProbeReason = "";

export function isFirestoreTemporarilySkipped() {
  return Date.now() < unavailableUntilMs;
}

export function getLastFirestoreError() {
  return lastProbeReason;
}

export function markFirestoreUnavailable(err) {
  lastProbeReason = err?.message || "Firestore unavailable";
  // Cache outage for 20s (short enough that enabling rules takes effect right away)
  unavailableUntilMs = Date.now() + 20000;
}

export function markFirestoreHealthy() {
  unavailableUntilMs = 0;
  lastProbeReason = "";
}
