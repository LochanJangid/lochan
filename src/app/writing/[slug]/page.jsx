import { notFound } from "next/navigation";
import WritingArticleView from "../../../components/WritingArticleView";
import { writingArticles } from "../../../../content/writing";
import {
  buildArticleMetadata,
  getWritingArticle,
  readArticleMarkdown,
} from "../../../lib/writing";

export function generateStaticParams() {
  return writingArticles
    .filter((a) => a.slug !== "rag-zero-to-hero")
    .map((a) => ({ slug: a.slug }));
}

export function generateMetadata({ params }) {
  const article = getWritingArticle(params.slug);
  return buildArticleMetadata(article);
}

export default function WritingLecturePage({ params }) {
  const article = getWritingArticle(params.slug);
  if (!article) {
    notFound();
  }

  const markdownContent = readArticleMarkdown(article.slug);

  return (
    <WritingArticleView
      article={article}
      markdownContent={markdownContent}
    />
  );
}
