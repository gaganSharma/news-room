import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Edit3, ExternalLink, Plus, Users } from "lucide-react";
import { getCurrentActor, isEditorOrAdmin } from "@/lib/rbac";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { formatRelativeTime } from "@/lib/time";

async function StudioDashboardContent() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login?callbackUrl=/studio");
  if (!isEditorOrAdmin(actor.role)) redirect("/");

  if (!isDatabaseConfigured()) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="border border-priority/40 bg-priority-soft p-6 text-sm text-ink">
          <p className="font-semibold">Database Required for Editor Studio</p>
          <p className="mt-1 text-ink-muted">
            Configure <code>DATABASE_URL</code> in <code>.env</code> and run{" "}
            <code>npm run db:push && npm run db:seed</code> to write and publish
            articles.
          </p>
        </div>
      </div>
    );
  }

  const [articles, subscriberCount] = await Promise.all([
    prisma.article.findMany({
      where: actor.role === "ADMIN" ? {} : { editorId: actor.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        slug: true,
        title: true,
        status: true,
        locality: true,
        likeCount: true,
        commentCount: true,
        publishedAt: true,
        updatedAt: true,
        section: { select: { name: true } },
        editor: { select: { name: true } },
      },
    }),
    prisma.editorSubscription.count({
      where: { editorId: actor.id },
    }),
  ]);

  const publishedCount = articles.filter((a) => a.status === "PUBLISHED").length;
  const draftCount = articles.filter((a) => a.status === "DRAFT").length;
  const totalLikes = articles.reduce((sum, a) => sum + a.likeCount, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-5">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
            Newsroom Studio · {actor.role}
          </p>
          <h1 className="broadsheet-headline mt-1 text-3xl font-bold text-ink">
            {actor.name}&apos;s Editorial Desk
          </h1>
        </div>

        <Link
          href="/studio/new"
          className="inline-flex items-center gap-2 bg-accent px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          <span>New Article</span>
        </Link>
      </div>

      {/* Metrics Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="border border-rule bg-paper-elevated p-4">
          <p className="font-mono text-[11px] uppercase text-ink-muted">
            Published
          </p>
          <p className="broadsheet-headline mt-1 text-3xl font-bold text-ink">
            {publishedCount}
          </p>
        </div>
        <div className="border border-rule bg-paper-elevated p-4">
          <p className="font-mono text-[11px] uppercase text-ink-muted">
            Drafts
          </p>
          <p className="broadsheet-headline mt-1 text-3xl font-bold text-ink">
            {draftCount}
          </p>
        </div>
        <div className="border border-rule bg-paper-elevated p-4">
          <p className="font-mono text-[11px] uppercase text-ink-muted">
            Subscribers
          </p>
          <p className="broadsheet-headline mt-1 flex items-center gap-2 text-3xl font-bold text-priority">
            <Users className="h-5 w-5" />
            <span>{subscriberCount}</span>
          </p>
        </div>
        <div className="border border-rule bg-paper-elevated p-4">
          <p className="font-mono text-[11px] uppercase text-ink-muted">
            Total Likes
          </p>
          <p className="broadsheet-headline mt-1 text-3xl font-bold text-ink">
            {totalLikes}
          </p>
        </div>
      </div>

      {/* Articles List */}
      <section className="mt-8 border border-rule bg-paper-elevated">
        <div className="border-b border-rule px-5 py-3">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
            Dispatches ({articles.length})
          </h2>
        </div>

        {articles.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-muted">
            No articles yet. Click <strong>New Article</strong> to write your
            first local story.
          </div>
        ) : (
          <div className="divide-y divide-rule">
            {articles.map((article) => (
              <div
                key={article.id}
                className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        article.status === "PUBLISHED"
                          ? "bg-ink text-paper"
                          : article.status === "DRAFT"
                            ? "bg-priority-soft text-priority"
                            : "bg-accent-soft text-accent"
                      }`}
                    >
                      {article.status}
                    </span>
                    <span className="font-mono text-[11px] text-accent">
                      {article.section.name}
                    </span>
                    <span className="text-ink-muted">·</span>
                    <span className="text-ink-muted">{article.locality}</span>
                    <span className="text-ink-muted">·</span>
                    <span className="font-mono text-[11px] text-ink-muted">
                      Updated {formatRelativeTime(article.updatedAt)}
                    </span>
                  </div>

                  <h3 className="broadsheet-headline text-lg font-bold text-ink">
                    {article.title}
                  </h3>

                  <p className="text-xs text-ink-muted">
                    By {article.editor.name} · {article.likeCount} likes ·{" "}
                    {article.commentCount} comments
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/studio/articles/${article.id}/edit`}
                    className="inline-flex items-center gap-1.5 border border-rule bg-paper px-3 py-1.5 text-xs font-semibold text-ink hover:border-rule-strong"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </Link>
                  {article.status === "PUBLISHED" && (
                    <Link
                      href={`/articles/${article.slug}`}
                      className="inline-flex items-center gap-1.5 border border-rule bg-paper px-3 py-1.5 text-xs font-semibold text-accent hover:border-rule-strong"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>View</span>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function StudioPage() {
  return (
    <main>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-ink-muted">
            Loading Editor Studio...
          </div>
        }
      >
        <StudioDashboardContent />
      </Suspense>
    </main>
  );
}
