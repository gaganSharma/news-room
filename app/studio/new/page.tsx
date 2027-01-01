import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentActor, isEditorOrAdmin } from "@/lib/rbac";
import { getActiveSections } from "@/lib/news-queries";
import { ArticleComposer } from "@/components/ArticleComposer";

async function NewArticleContent() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login?callbackUrl=/studio/new");
  if (!isEditorOrAdmin(actor.role)) redirect("/");

  const sections = await getActiveSections();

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
          New Dispatch
        </p>
        <h1 className="broadsheet-headline mt-1 text-3xl font-bold text-ink">
          Write Article &amp; Feed Summary
        </h1>
      </header>

      <ArticleComposer sections={sections} editorName={actor.name} />
    </div>
  );
}

export default function NewArticlePage() {
  return (
    <main>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-ink-muted">
            Loading article composer...
          </div>
        }
      >
        <NewArticleContent />
      </Suspense>
    </main>
  );
}
