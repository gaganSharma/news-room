import { Suspense } from "react";
import Link from "next/link";
import { Newspaper, PenTool, Users } from "lucide-react";
import { getCurrentActor } from "@/lib/rbac";
import {
  getActiveSections,
  getPublicFeed,
  type FeedSort,
} from "@/lib/news-queries";
import { FeedToolbar } from "@/components/FeedToolbar";
import { NewspaperArticleCard } from "@/components/NewspaperArticleCard";

interface HomeSearchParams {
  section?: string;
  sort?: string;
  q?: string;
}

function normalizeSort(val?: string): FeedSort {
  if (val === "top" || val === "subscribed") return val;
  return "latest";
}

async function NewsFeedContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<HomeSearchParams>;
}) {
  const sp = await searchParamsPromise;
  const sort = normalizeSort(sp.sort);
  const actor = await getCurrentActor();

  const [sections, feedResult] = await Promise.all([
    getActiveSections(),
    getPublicFeed({
      sectionSlug: sp.section,
      sort,
      query: sp.q,
      viewerId: actor?.id,
    }),
  ]);

  const { articles, isDemoMode } = feedResult;

  // Deduplicate featured editors from visible articles for sidebar discovery
  const featuredEditors = Array.from(
    new Map(articles.map((a) => [a.editor.id, a.editor])).values()
  ).slice(0, 5);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      {isDemoMode && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border border-priority/40 bg-priority-soft px-4 py-2.5 text-xs text-ink">
          <span>
            <strong>Preview Edition:</strong> Showing sample local stories.
            Configure Supabase <code>DATABASE_URL</code> and{" "}
            <code>DIRECT_URL</code> in <code>.env</code> and run{" "}
            <code>npm run db:push && npm run db:seed</code> for live accounts &
            publishing.
          </span>
        </div>
      )}

      <FeedToolbar
        sections={sections}
        activeSection={sp.section}
        activeSort={sort}
        activeQuery={sp.q}
        isAuthenticated={Boolean(actor)}
      />

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Main Social Newspaper Feed */}
        <section className="space-y-5 lg:col-span-8">
          {articles.length === 0 ? (
            <div className="border border-rule bg-paper-elevated p-10 text-center">
              <Newspaper className="mx-auto h-8 w-8 text-ink-muted" />
              <h2 className="broadsheet-headline mt-3 text-xl font-bold text-ink">
                No dispatches match this view
              </h2>
              <p className="mt-1.5 text-sm text-ink-muted">
                {sort === "subscribed"
                  ? "Subscribe to local editors on any story to see their dispatches prioritized here."
                  : "Try clearing your search or switching back to All Desks."}
              </p>
              <Link
                href="/"
                className="mt-4 inline-block border border-rule-strong bg-ink px-4 py-2 text-xs font-semibold uppercase tracking-wider text-paper"
              >
                Reset Feed
              </Link>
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
        </section>

        {/* Broadsheet Sidebar */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="border border-rule bg-paper-elevated p-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
              About This Edition
            </p>
            <h2 className="broadsheet-headline mt-1.5 text-xl font-bold text-ink">
              Read Free. Engage When Ready.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Every neighborhood report is open to read without an account. Sign
              in anytime to vote on stories, discuss with neighbors, or
              subscribe for priority alerts from trusted local editors.
            </p>
            {!actor && (
              <div className="mt-4 flex gap-2">
                <Link
                  href="/register"
                  className="flex-1 bg-ink px-3 py-2 text-center text-xs font-semibold uppercase tracking-wider text-paper hover:opacity-90"
                >
                  Join Free
                </Link>
                <Link
                  href="/login"
                  className="flex-1 border border-rule-strong px-3 py-2 text-center text-xs font-semibold uppercase tracking-wider text-ink hover:bg-paper-muted"
                >
                  Sign In
                </Link>
              </div>
            )}
          </div>

          {featuredEditors.length > 0 && (
            <div className="border border-rule bg-paper-elevated p-5">
              <div className="flex items-center gap-2 border-b border-rule pb-2.5">
                <Users className="h-4 w-4 text-accent" />
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
                  Local Desk Editors
                </h3>
              </div>
              <ul className="mt-3 divide-y divide-rule">
                {featuredEditors.map((editor) => (
                  <li key={editor.id} className="py-2.5 first:pt-0 last:pb-0">
                    <Link
                      href={`/editors/${editor.id}`}
                      className="group block"
                    >
                      <p className="text-sm font-semibold text-ink group-hover:text-accent">
                        {editor.name}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {editor.beat ?? "Local Correspondent"}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(actor?.role === "EDITOR" || actor?.role === "ADMIN") && (
            <div className="border border-rule-strong bg-paper-muted p-5">
              <div className="flex items-center gap-2">
                <PenTool className="h-4 w-4 text-accent" />
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
                  Newsroom Desk
                </h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                Publish a new local report and select the exact section to
                highlight on the front-page feed.
              </p>
              <Link
                href="/studio/new"
                className="mt-3 inline-block bg-accent px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:opacity-90"
              >
                Write New Article
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<HomeSearchParams>;
}) {
  return (
    <main>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-8">
            <div className="space-y-4">
              <div className="h-20 animate-pulse border border-rule bg-paper-elevated" />
              <div className="h-56 animate-pulse border border-rule bg-paper-elevated" />
              <div className="h-56 animate-pulse border border-rule bg-paper-elevated" />
            </div>
          </div>
        }
      >
        <NewsFeedContent searchParamsPromise={searchParams} />
      </Suspense>
    </main>
  );
}
