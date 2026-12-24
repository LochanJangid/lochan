import { NextResponse } from "next/server";
import {
  StoreError,
  deleteDiscussion,
  getDiscussionById,
  updateDiscussion,
} from "../../../../lib/discussionsStore";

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
  console.error("[api/discussions/[id]] error:", err);
  return NextResponse.json(
    { error: "Internal server error." },
    { status: 500, headers: NO_STORE_HEADERS }
  );
}

export async function GET(request, { params }) {
  try {
    const result = await getDiscussionById(params?.id, {
      idToken: getIdToken(request),
    });
    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request, { params }) {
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
    const actorId = request.headers.get("x-actor-id") || body?.actorId || "";
    const result = await updateDiscussion(
      params?.id,
      { ...body, actorId },
      { idToken: getIdToken(request) }
    );
    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request, { params }) {
  try {
    const { searchParams } = new URL(request.url);
    let bodyActor = "";
    try {
      const contentType = request.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const body = await request.json();
        bodyActor = body?.actorId || "";
      }
    } catch {
      // ignore empty/invalid body on DELETE
    }
    const actorId =
      request.headers.get("x-actor-id") ||
      searchParams.get("actorId") ||
      bodyActor;
    const result = await deleteDiscussion(params?.id, actorId, {
      idToken: getIdToken(request),
    });
    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (err) {
    return errorResponse(err);
  }
}
