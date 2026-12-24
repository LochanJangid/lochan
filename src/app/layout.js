import "./globals.css";
import { ProgressProvider } from "../components/ProgressProvider";
import LevelWidget from "../components/LevelWidget";
import { SITE_URL } from "../lib/siteConfig";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  verification: {
    google: "LNqL4J9FnqznNvyiS8GLxxdd6t5axBKdoBA1_vHTfbs",
  },
  title: "Lochan Jangid — First-Principles ML & Deep Learning",
  description:
    "Structured, free machine learning and deep learning playlists taught from scratch—with manual derivations, runnable Colab notebooks, interactive browser labs, and primary research papers.",
  openGraph: {
    title: "Lochan Jangid — First-Principles ML & Deep Learning",
    description:
      "Master machine learning from the math up. Free playlists on ML & DL and AI engineering, with runnable notebooks and interactive labs.",
    url: SITE_URL,
    siteName: "Lochan Jangid",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Lochan Jangid — First-Principles ML & Deep Learning",
    description:
      "Master machine learning from the math up. Free playlists on ML & DL and AI engineering, with runnable notebooks and interactive labs.",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-white text-[#0f172a] antialiased">
        <ProgressProvider>
          <LevelWidget />
          {children}
        </ProgressProvider>
      </body>
    </html>
  );
}
