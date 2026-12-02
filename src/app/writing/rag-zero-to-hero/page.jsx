import WritingArticleView from "../../../components/WritingArticleView";
import {
  buildArticleMetadata,
  getWritingArticle,
  readArticleMarkdown,
} from "../../../lib/writing";

const article = getWritingArticle("rag-zero-to-hero");

export const metadata = buildArticleMetadata(article);

export default function RagZeroToHeroPage() {
  const markdownContent = readArticleMarkdown(article.slug);

  const leadContent = (
    <p className="font-sans text-base sm:text-lg text-[var(--mute)] leading-relaxed max-w-[70ch]">
      Learn <span className="marker-highlight">Retrieval-Augmented Generation</span> from scratch with Python in this comprehensive guide. We progress from <span className="marker-highlight">Naive RAG</span> to <span className="marker-highlight">Advanced &amp; Modular RAG</span>, examining vector indexing, sparse TF-IDF retrieval, and reciprocal rank fusion step by step.
    </p>
  );

  return (
    <WritingArticleView
      article={article}
      markdownContent={markdownContent}
      leadContent={leadContent}
    />
  );
}
