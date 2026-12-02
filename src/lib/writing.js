import fs from "fs";
import path from "path";
import { writingArticles } from "../../content/writing";

/**
 * Look up a lecture/article entry by slug.
 */
export function getWritingArticle(slug) {
  return writingArticles.find((a) => a.slug === slug) || null;
}

/**
 * Load companion markdown content for an article if present on disk.
 */
export function readArticleMarkdown(slug) {
  const filePath = path.join(process.cwd(), "content", "writing", `${slug}.md`);
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf-8").trim();
      return raw.length > 0 ? raw : null;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Build Next.js route metadata for a lecture/article page.
 */
export function buildArticleMetadata(article) {
  if (!article) {
    return {
      title: "Lecture Not Found — Lochan Jangid",
    };
  }

  const description = article.metaDescription || article.summary;
  const thumbnail = `https://i.ytimg.com/vi/${article.youtubeId}/hqdefault.jpg`;

  return {
    title: `${article.title} — Lochan Jangid`,
    description,
    alternates: {
      canonical: `/writing/${article.slug}`,
    },
    openGraph: {
      title: article.title,
      description,
      url: `/writing/${article.slug}`,
      type: "video.other",
      images: [
        {
          url: thumbnail,
          width: 480,
          height: 360,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description,
      images: [thumbnail],
    },
  };
}
