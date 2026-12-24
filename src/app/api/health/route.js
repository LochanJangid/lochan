import { NextResponse } from "next/server";
import {
  firestoreListCollection,
  getFirebaseServerConfig,
  markFirestoreHealthy,
  markFirestoreUnavailable,
} from "../../../lib/firebaseFirestoreRest";
import { getDiscussionsBackendStatus } from "../../../lib/discussionsStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const cfg = getFirebaseServerConfig();
  let firestoreReachable = false;
  let firestoreError = null;

  if (cfg.configured) {
    try {
      await firestoreListCollection("discussions", { pageSize: 1 });
      firestoreReachable = true;
      markFirestoreHealthy();
    } catch (err) {
      firestoreReachable = false;
      firestoreError = err?.message || "Firestore unavailable";
      markFirestoreUnavailable(err);
    }
  }

  return NextResponse.json(
    {
      ok: true,
      timestamp: new Date().toISOString(),
      environment: process.env.VERCEL ? "vercel" : "local",
      firebase: {
        configured: cfg.configured,
        projectId: cfg.projectId || null,
        firestoreReachable,
        firestoreError,
        envChecklist: {
          NEXT_PUBLIC_FIREBASE_API_KEY: Boolean(
            process.env.NEXT_PUBLIC_FIREBASE_API_KEY
          ),
          NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: Boolean(
            process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
          ),
          NEXT_PUBLIC_FIREBASE_PROJECT_ID: Boolean(
            process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
          ),
          NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: Boolean(
            process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
          ),
          NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: Boolean(
            process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
          ),
          NEXT_PUBLIC_FIREBASE_APP_ID: Boolean(
            process.env.NEXT_PUBLIC_FIREBASE_APP_ID
          ),
        },
      },
      discussions: getDiscussionsBackendStatus(),
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
