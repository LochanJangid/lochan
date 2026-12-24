import { NextResponse } from "next/server";
import {
  sanitizeAvatarId,
  saveProfileAvatar,
} from "../../../lib/avatarStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    const uid = sanitizeAvatarId(
      request.headers.get("x-actor-id") || body?.uid || ""
    );
    if (!uid) {
      return NextResponse.json(
        { error: "Missing valid user ID." },
        { status: 400 }
      );
    }

    const auth = request.headers.get("authorization") || "";
    const idToken = auth.toLowerCase().startsWith("bearer ")
      ? auth.slice(7).trim()
      : "";

    const saved = await saveProfileAvatar(uid, body?.dataUrl, { idToken });
    if (!saved) {
      return NextResponse.json(
        { error: "Please upload a PNG, JPEG, or WebP image under 180 KB." },
        { status: 400 }
      );
    }

    return NextResponse.json(saved, {
      status: 200,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (err) {
    console.error("[api/avatar] error:", err);
    return NextResponse.json(
      { error: "Failed to save avatar." },
      { status: 500 }
    );
  }
}
