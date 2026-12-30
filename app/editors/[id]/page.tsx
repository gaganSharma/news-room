import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentActor } from "@/lib/rbac";
import { getEditorProfile } from "@/lib/news-queries";
import { NewspaperArticleCard } from "@/components/NewspaperArticleCard";
import { EditorSubscribeButton } from "@/components/EditorSubscribeButton";

async function EditorProfileContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  const actor = await getCurrentActor();
  const { editor, isSubscribed, articles } = await getEditorProfile(
    id,
    actor?.id
  );

  if (!editor) {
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

      <section className="border border-rule bg-paper-elevated p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-rule pb-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-accent">
              {editor.beat ?? "Local News Editor"}
            </p>
            <h1 className="broadsheet-headline mt-1 text-3xl font-bold text-ink">
              {editor.name}
            </h1>
            {editor.bio && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
                {editor.bio}
              </p>
            )}
          </div>

          <EditorSubscribeButton
            editorId={editor.id}
            initialSubscribed={isSubscribed}
            initialCount={editor.subscriberCount ?? 0}
            isAuthenticated={Boolean(actor)}
          />
        </div>

        <p className="mt-4 font-mono text-xs uppercase tracking-wider text-ink-muted">
          Published Dispatches ({articles.length})
        </p>
      </section>

      <div className="mt-6 space-y-5">
        {articles.length === 0 ? (
          <div className="border border-dashed border-rule bg-paper-elevated p-8 text-center text-sm text-ink-muted">
            This editor has not published any stories yet.
          </div>
        ) : (
          articles.map((article) => (
            <NewspaperArticleCard
              key={article.id}
              article={article}
              isAuthenticated={Boolean(actor)}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main>
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl px-4 py-10">
            <div className="border border-rule bg-paper-elevated p-8 text-sm text-ink-muted">
              Loading editor desk...
            </div>
          </div>
        }
      >
        <EditorProfileContent paramsPromise={params} />
      </Suspense>
    </main>
  );
}
