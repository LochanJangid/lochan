import { NextResponse } from "next/server";
import {
  StoreError,
  createDiscussion,
  listDiscussions,
} from "../../../lib/discussionsStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

function getIdToken(request) {
  const auth = request.headers.get("authorization") || "";
  return auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
}

function errorResponse(err) {
  if (err instanceof StoreError) {
    return NextResponse.json(
      { error: err.message },
      { status: err.status, headers: NO_STORE_HEADERS }
    );
  }
  console.error("[api/discussions] error:", err);
  return NextResponse.json(
    { error: "Internal server error." },
    { status: 500, headers: NO_STORE_HEADERS }
  );
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const result = await listDiscussions(
      {
        category: searchParams.get("category") || "all",
        lectureId: searchParams.get("lectureId") || "all",
        q: searchParams.get("q") || "",
        sort: searchParams.get("sort") || "latest",
        limit: searchParams.get("limit"),
        offset: searchParams.get("offset"),
      },
      { idToken: getIdToken(request) }
    );
    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (err) {
    return errorResponse(err);
  }
}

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
    const result = await createDiscussion(body, {
      idToken: getIdToken(request),
    });
    return NextResponse.json(result, {
      status: 201,
      headers: NO_STORE_HEADERS,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
