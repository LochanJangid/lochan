import { Suspense } from "react";
import VideosStudio from "../../components/VideosStudio";

export const metadata = {
  title: "Video Lectures & Tutorials | Lochan Jangid",
  description:
    "Watch full first-principles machine learning lectures by Lochan Jangid with interactive timestamp chapters, suggested exercises, and companion study notes.",
};

export default function VideosPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-6xl px-4 py-12 font-mono text-sm text-[var(--mute)]">
          Loading video studio...
        </main>
      }
    >
      <VideosStudio />
    </Suspense>
  );
}
