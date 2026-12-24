import { NextResponse } from "next/server";
import { exportDiscussionsSnapshot } from "../../../../lib/discussionsStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const auth = request.headers.get("authorization") || "";
    const idToken = auth.toLowerCase().startsWith("bearer ")
      ? auth.slice(7).trim()
      : "";
    const snapshot = await exportDiscussionsSnapshot({ idToken });
    const dateStamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(JSON.stringify(snapshot, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="lochan-discussions-${dateStamp}.json"`,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    console.error("[api/discussions/export] error:", err);
    return NextResponse.json(
      { error: "Failed to export discussions." },
      { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
