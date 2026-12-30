import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCurrentActor } from "@/lib/rbac";
import { getArticleBySlug } from "@/lib/news-queries";
import { ArticleModalShell } from "@/components/ArticleModalShell";
import { ArticleView } from "@/components/ArticleView";

async function ModalArticleContent({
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
    <ArticleModalShell slug={slug}>
      <ArticleView
        article={article}
        isAuthenticated={Boolean(actor)}
        isDemoMode={isDemoMode}
        inModal
      />
    </ArticleModalShell>
  );
}

export default function InterceptedArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/60 p-6">
          <div className="w-full max-w-2xl border border-rule bg-paper-elevated p-8 text-center text-sm text-ink-muted">
            Opening dispatch...
          </div>
        </div>
      }
    >
      <ModalArticleContent paramsPromise={params} />
    </Suspense>
  );
}
