import { NextResponse } from "next/server";
import { loadProfileAvatar, sanitizeAvatarId } from "../../../../lib/avatarStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
  try {
    const uid = sanitizeAvatarId(params?.id || "");
    if (!uid) {
      return NextResponse.json({ error: "Invalid avatar ID." }, { status: 400 });
    }
    const avatar = await loadProfileAvatar(uid);
    if (!avatar) {
      return NextResponse.json({ error: "Avatar not found." }, { status: 404 });
    }
    const buffer = Buffer.from(avatar.base64, "base64");
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": avatar.mime,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch (err) {
    console.error("[api/avatar/[id]] error:", err);
    return NextResponse.json(
      { error: "Failed to load avatar." },
      { status: 500 }
    );
  }
}
