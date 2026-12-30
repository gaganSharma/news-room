import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentActor } from "@/lib/rbac";
import { getArticleBySlug } from "@/lib/news-queries";
import { ArticleView } from "@/components/ArticleView";

async function StandaloneArticleContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  const { slug } = await paramsPromise;
  const actor = await getCurrentActor();
  const { article, isDemoMode } = await getArticleBySlug(slug, actor?.id);

  if (!article) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <div className="mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Front Page</span>
        </Link>
      </div>

      <ArticleView
        article={article}
        isAuthenticated={Boolean(actor)}
        isDemoMode={isDemoMode}
      />
    </div>
  );
}

export default function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main>
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl px-4 py-10">
            <div className="border border-rule bg-paper-elevated p-8 text-sm text-ink-muted">
              Loading article...
            </div>
          </div>
        }
      >
        <StandaloneArticleContent paramsPromise={params} />
      </Suspense>
    </main>
  );
}
