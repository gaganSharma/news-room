import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentActor, isEditorOrAdmin } from "@/lib/rbac";
import { getActiveSections } from "@/lib/news-queries";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import type { ArticleBlock } from "@/lib/sanitize";
import { ArticleComposer } from "@/components/ArticleComposer";

async function EditArticleContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");
  if (!isEditorOrAdmin(actor.role)) redirect("/");
  if (!isDatabaseConfigured()) redirect("/studio");

  const { id } = await paramsPromise;
  const [sections, article] = await Promise.all([
    getActiveSections(),
    prisma.article.findUnique({
      where: { id },
      select: {
        id: true,
        editorId: true,
        title: true,
        subtitle: true,
        sectionId: true,
        locality: true,
        coverImageUrl: true,
        feedDisplayStyle: true,
        bodyBlocks: true,
        feedSectionLabel: true,
        feedExcerpt: true,
        status: true,
      },
    }),
  ]);

  if (!article) notFound();
  if (article.editorId !== actor.id && actor.role !== "ADMIN") redirect("/studio");

  const blocks = Array.isArray(article.bodyBlocks)
    ? (article.bodyBlocks as unknown as ArticleBlock[])
    : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-4">
        <Link
          href="/studio"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Studio</span>
        </Link>
      </div>

      <header className="mb-6 border-b border-rule pb-4">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
          Edit Dispatch
        </p>
        <h1 className="broadsheet-headline mt-1 text-3xl font-bold text-ink">
          Update Article & Feed Section
        </h1>
      </header>

      <ArticleComposer
        sections={sections}
        editorName={actor.name}
        initialArticle={{
          id: article.id,
          title: article.title,
          subtitle: article.subtitle ?? "",
          sectionId: article.sectionId,
          locality: article.locality,
          coverImageUrl: article.coverImageUrl ?? "",
          feedDisplayStyle: article.feedDisplayStyle,
          blocks,
          feedSectionLabel: article.feedSectionLabel ?? "",
          feedExcerpt: article.feedExcerpt,
          status:
            article.status === "HIDDEN" ? "DRAFT" : article.status,
        }}
      />
    </div>
  );
}

export default function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-ink-muted">
            Loading editor...
          </div>
        }
      >
        <EditArticleContent paramsPromise={params} />
      </Suspense>
    </main>
  );
}
