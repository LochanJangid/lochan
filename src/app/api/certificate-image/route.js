import { ImageResponse } from "next/server";
import { decodeShareProfile, LEVELS, TOTAL_CHAPTERS, TOTAL_EXAMS } from "../../../lib/levels";
import { loadProfileAvatar } from "../../../lib/avatarStore";
import { SITE_HOST } from "../../../lib/siteConfig";

export const runtime = "nodejs";

async function resolveCertificateAvatar(rawPhotoUrl) {
  if (!rawPhotoUrl || typeof rawPhotoUrl !== "string") return "";

  // Same-origin hosted uploaded avatar (/api/avatar/<id>?v=...) — read straight from store
  const apiMatch = /\/api\/avatar\/([a-zA-Z0-9_-]{1,100})/.exec(rawPhotoUrl);
  if (apiMatch) {
    try {
      const saved = await loadProfileAvatar(apiMatch[1]);
      if (saved?.dataUrl) return saved.dataUrl;
    } catch {
      return "";
    }
  }

  // External https:// photo (e.g. Google Sign-In photoURL) — inline as base64 data URI for reliable Satori rendering
  if (rawPhotoUrl.startsWith("https://")) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(rawPhotoUrl, {
        signal: controller.signal,
        headers: { Accept: "image/*" },
      });
      if (!res.ok) return "";
      const ct = (res.headers.get("content-type") || "").split(";")[0].trim();
      if (!ct.startsWith("image/")) return "";
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length === 0 || buf.length > 500000) return "";
      return `data:${ct};base64,${buf.toString("base64")}`;
    } catch {
      return "";
    } finally {
      clearTimeout(timer);
    }
  }

  return "";
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const viewToken = searchParams.get("view");
  const decoded = viewToken ? decodeShareProfile(viewToken) : null;

  const displayName = decoded?.displayName || "First-Principles Scholar";
  const level = decoded?.level || LEVELS[0];
  const masteryScore = decoded?.masteryScore ?? 0;
  const chaptersDone = decoded?.chaptersDone ?? 0;
  const examsDone = decoded?.examsDone ?? 0;
  const bestExamScore = decoded?.bestExamScore ?? 0;
  const credentialId = decoded?.credentialId || "LJ-MLDL-2026";
  const issuedDate = decoded?.issuedDate || new Date().toISOString().slice(0, 10);
  const photoUrl = await resolveCertificateAvatar(decoded?.photoUrl || "");

  const statement = `An independent, math-first curriculum covering derivations, from-scratch Python & PyTorch implementation, and applied ML systems. Recorded progress: ${chaptersDone} of ${TOTAL_CHAPTERS} syllabus lessons and ${examsDone} of ${TOTAL_EXAMS} tests${
    examsDone > 0 ? ` (highest score: ${bestExamScore}%)` : ""
  }.`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          position: "relative",
          background: "linear-gradient(135deg, #fdfcf9 0%, #f6f3ec 100%)",
          color: "#18181b",
          fontFamily: "Georgia, serif",
          padding: "24px",
        }}
      >
        {/* Outer & inner warm-grey borders */}
        <div
          style={{
            display: "flex",
            width: "100%",
            height: "100%",
            border: "2px solid #d4cfc4",
            padding: "10px",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              width: "100%",
              height: "100%",
              border: "1px solid #e6e1d7",
              padding: "40px 44px",
              justifyContent: "space-between",
              position: "relative",
            }}
          >
            {/* Left formal certificate body */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                width: "800px",
                paddingRight: "32px",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column" }}>
                {/* Top-left creator brand */}
                <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                  <div
                    style={{
                      width: "46px",
                      height: "46px",
                      borderRadius: "9999px",
                      border: "1.5px solid #c9c2b5",
                      background: "#1c222b",
                      color: "#f9f7f2",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "18px",
                      fontWeight: 700,
                    }}
                  >
                    LJ
                  </div>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <div
                      style={{
                        fontSize: "19px",
                        fontWeight: 700,
                        color: "#18181b",
                      }}
                    >
                      Lochan Jangid
                    </div>
                    <div
                      style={{
                        fontSize: "11px",
                        letterSpacing: "2px",
                        color: "#78716c",
                        fontFamily: "sans-serif",
                      }}
                    >
                      FIRST-PRINCIPLES ML &amp; DEEP LEARNING
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: "36px",
                    fontSize: "12px",
                    letterSpacing: "3px",
                    color: "#78716c",
                    fontFamily: "sans-serif",
                    fontWeight: 600,
                  }}
                >
                  CERTIFICATE OF ACHIEVEMENT
                </div>

                <div
                  style={{
                    marginTop: "12px",
                    fontSize: "14px",
                    color: "#78716c",
                  }}
                >
                  {issuedDate}
                </div>

                <div
                  style={{
                    marginTop: "10px",
                    display: "flex",
                    alignItems: "baseline",
                    flexWrap: "wrap",
                    gap: "12px",
                    lineHeight: 1.08,
                  }}
                >
                  <span
                    style={{
                      fontSize: "48px",
                      fontWeight: 700,
                      color: level.nameColor || "#18181b",
                    }}
                  >
                    {displayName}
                  </span>
                  <span
                    style={{
                      fontSize: "30px",
                      fontWeight: 600,
                      fontStyle: "italic",
                      color: "#6c6252",
                    }}
                  >
                    {`The ${level.name}`}
                  </span>
                </div>

                <div
                  style={{
                    marginTop: "14px",
                    width: "680px",
                    height: "1px",
                    background: "#d8d2c7",
                  }}
                />

                <div
                  style={{
                    marginTop: "16px",
                    fontSize: "16px",
                    fontStyle: "italic",
                    color: "#57534e",
                  }}
                >
                  has successfully completed the milestone requirements in
                </div>

                <div
                  style={{
                    marginTop: "8px",
                    fontSize: "25px",
                    fontWeight: 700,
                    color: "#1f242c",
                  }}
                >
                  First-Principles Machine Learning &amp; Deep Learning
                </div>

                <div
                  style={{
                    marginTop: "10px",
                    display: "flex",
                    alignItems: "baseline",
                    gap: "10px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "20px",
                      letterSpacing: "1.4px",
                      fontFamily: "sans-serif",
                      fontWeight: 700,
                      color: "#6c6252",
                    }}
                  >
                    {`${level.code}:`}
                  </span>
                  <span
                    style={{
                      fontSize: "34px",
                      fontWeight: 700,
                      color: "#1f242c",
                      fontFamily: "Georgia, serif",
                      lineHeight: 1,
                    }}
                  >
                    {level.name}
                  </span>
                  <span
                    style={{
                      fontSize: "20px",
                      fontFamily: "sans-serif",
                      fontWeight: 600,
                      color: "#6c6252",
                    }}
                  >
                    {`· ${level.tag}`}
                  </span>
                </div>

                <div
                  style={{
                    marginTop: "14px",
                    fontSize: "14px",
                    lineHeight: 1.45,
                    fontFamily: "sans-serif",
                    color: "#57534e",
                  }}
                >
                  {statement}
                </div>
              </div>

              {/* Empty signature area + bottom verification */}
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div
                  style={{
                    width: "220px",
                    height: "36px",
                    borderBottom: "1px solid #b8b0a1",
                  }}
                />
                <div
                  style={{
                    marginTop: "14px",
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "11px",
                    fontFamily: "monospace",
                    color: "#78716c",
                  }}
                >
                  <span style={{ display: "flex" }}>{`Certificate ID: ${credentialId}`}</span>
                  <span style={{ display: "flex" }}>{`Verify: ${SITE_HOST}/verify/${credentialId}`}</span>
                </div>
              </div>
            </div>

            {/* Right-side vertical ribbon & circular seal */}
            <div
              style={{
                width: "210px",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                background: "linear-gradient(180deg, #1c222b 0%, #252c38 55%, #1a2029 100%)",
                borderLeft: "1px solid rgba(216,204,179,0.4)",
                borderRight: "1px solid rgba(216,204,179,0.4)",
                padding: "46px 18px 34px 18px",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  color: "rgba(226,219,204,0.88)",
                  fontFamily: "sans-serif",
                  fontSize: "11px",
                  letterSpacing: "2.4px",
                  fontWeight: 600,
                }}
              >
                <span>ACADEMIC</span>
                <span>CREDENTIAL</span>
              </div>

              <div
                style={{
                  width: "142px",
                  height: "142px",
                  borderRadius: "9999px",
                  border: "3px solid #c8beaa",
                  background: "#f9f7f2",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "8px",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: "9999px",
                    background: "#ece8de",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "hidden",
                    fontSize: "40px",
                    fontWeight: 700,
                    color: "#1f242c",
                  }}
                >
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={displayName}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    <svg
                      width="96"
                      height="96"
                      viewBox="0 0 64 64"
                      fill="none"
                    >
                      <circle cx="32" cy="24" r="11" fill="#b5aea0" />
                      <path
                        d="M12 56c2-11.5 10.2-18 20-18s18 6.5 20 18"
                        fill="#b5aea0"
                      />
                    </svg>
                  )}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <span
                  style={{
                    fontFamily: "monospace",
                    fontSize: "12px",
                    color: "#e5dccb",
                    letterSpacing: "1.6px",
                  }}
                >
                  {level.code}
                </span>
                <span
                  style={{
                    fontSize: "24px",
                    color: "#ffffff",
                    fontWeight: 700,
                    textAlign: "center",
                    fontFamily: "Georgia, serif",
                    lineHeight: 1.1,
                  }}
                >
                  {level.name}
                </span>
                <span
                  style={{
                    fontSize: "11px",
                    color: "#e5dccb",
                    fontFamily: "sans-serif",
                    fontWeight: 600,
                    letterSpacing: "1.6px",
                    textAlign: "center",
                  }}
                >
                  {level.tag.toUpperCase()}
                </span>
                <span
                  style={{
                    fontFamily: "sans-serif",
                    fontSize: "11px",
                    color: "rgba(226,219,204,0.75)",
                    display: "flex",
                  }}
                >
                  {`${masteryScore}% Curriculum Mastery`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
