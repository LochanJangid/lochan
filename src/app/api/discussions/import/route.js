import { NextResponse } from "next/server";
import {
  StoreError,
  importLegacyDiscussions,
} from "../../../../lib/discussionsStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    const threads = Array.isArray(body) ? body : body?.threads;
    if (!Array.isArray(threads)) {
      return NextResponse.json(
        { error: "Expected an array of discussions to import." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    const auth = request.headers.get("authorization") || "";
    const idToken = auth.toLowerCase().startsWith("bearer ")
      ? auth.slice(7).trim()
      : "";
    const result = await importLegacyDiscussions(threads, { idToken });
    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.status, headers: NO_STORE_HEADERS }
      );
    }
    console.error("[api/discussions/import] error:", err);
    return NextResponse.json(
      { error: "Failed to import discussions." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
