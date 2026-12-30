"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  BellPlus,
  BellRing,
  Flag,
  MapPin,
  MessageSquare,
  Pin,
  Share2,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import type { FeedArticleItem } from "@/lib/demo-data";
import { formatFullTimestamp, formatRelativeTime } from "@/lib/time";
import { useAuthPrompt } from "@/components/AuthPromptContext";

interface NewspaperArticleCardProps {
  article: FeedArticleItem;
  isAuthenticated: boolean;
}

export function NewspaperArticleCard({
  article,
  isAuthenticated,
}: NewspaperArticleCardProps) {
  const router = useRouter();
  const { openAuthPrompt } = useAuthPrompt();
  const [likes, setLikes] = useState(article.likeCount);
  const [dislikes, setDislikes] = useState(article.dislikeCount);
  const [viewerVote, setViewerVote] = useState<1 | -1 | 0>(article.viewerVote);
  const [isSubscribed, setIsSubscribed] = useState(
    article.isSubscribedToEditor
  );
  const [copied, setCopied] = useState(false);

  async function handleVote(value: 1 | -1) {
    if (!isAuthenticated) {
      openAuthPrompt(value === 1 ? "like" : "dislike");
      return;
    }

    const prevVote = viewerVote;
    const prevLikes = likes;
    const prevDislikes = dislikes;

    // Optimistic update
    const nextVote: 1 | -1 | 0 = prevVote === value ? 0 : value;
    setViewerVote(nextVote);
    setLikes(
      prevLikes +
        (nextVote === 1 ? 1 : 0) -
        (prevVote === 1 ? 1 : 0)
    );
    setDislikes(
      prevDislikes +
        (nextVote === -1 ? 1 : 0) -
        (prevVote === -1 ? 1 : 0)
    );

    try {
      const res = await fetch(`/api/articles/${article.id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
      });
      if (!res.ok) throw new Error("Vote failed");
      const data = await res.json();
      setLikes(data.likeCount);
      setDislikes(data.dislikeCount);
      setViewerVote(data.viewerVote);
    } catch {
      setViewerVote(prevVote);
      setLikes(prevLikes);
      setDislikes(prevDislikes);
    }
  }

  async function handleSubscribe() {
    if (!isAuthenticated) {
      openAuthPrompt("subscribe");
      return;
    }

    const prev = isSubscribed;
    setIsSubscribed(!prev);

    try {
      const res = await fetch(`/api/editors/${article.editor.id}/subscribe`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Subscribe failed");
      const data = await res.json();
      setIsSubscribed(Boolean(data.subscribed));
    } catch {
      setIsSubscribed(prev);
    }
  }

  function handleReport() {
    if (!isAuthenticated) {
      openAuthPrompt("report");
      return;
    }
    router.push(`/articles/${article.slug}#report`);
  }

  async function handleShare() {
    const url = `${window.location.origin}/articles/${article.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  const isBreaking = article.feedDisplayStyle === "BREAKING_DISPATCH";

  return (
    <article
      className={`border bg-paper-elevated transition hover:border-rule-strong ${
        isBreaking ? "border-accent/60 shadow-sm" : "border-rule"
      }`}
    >
      {/* Top breaking/dispatch rule */}
      {isBreaking && (
        <div className="flex items-center justify-between bg-accent px-4 py-1 text-[11px] font-bold uppercase tracking-widest text-white">
          <span>Breaking Local Dispatch</span>
          {article.isPinned && (
            <span className="inline-flex items-center gap-1">
              <Pin className="h-3 w-3" />
              Front Page Lead
            </span>
          )}
        </div>
      )}

      <div className="p-5 sm:p-6">
        {/* Section Kicker, Locality, Editor Name & Posted Time */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule pb-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/?section=${article.section.slug}`}
              className="bg-paper-muted px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent hover:underline"
            >
              {article.section.name}
            </Link>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted">
              <MapPin className="h-3 w-3" />
              {article.locality}
            </span>
            {article.isPinned && !isBreaking && (
              <span className="inline-flex items-center gap-1 bg-priority-soft px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-priority">
                <Pin className="h-3 w-3" />
                Pinned
              </span>
            )}
          </div>

          {/* Mandatory Editor Name + Posted Time visible directly on feed card */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <span>
              By{" "}
              <Link
                href={`/editors/${article.editor.id}`}
                className="font-semibold text-ink underline-offset-2 hover:text-accent hover:underline"
              >
                {article.editor.name}
              </Link>
            </span>
            <span>·</span>
            <time
              dateTime={article.publishedAt}
              title={formatFullTimestamp(article.publishedAt)}
              className="font-mono text-[11px]"
            >
              {formatRelativeTime(article.publishedAt)}
            </time>
          </div>
        </div>

        {/* Clickable Headline & Editor-Selected Feed Section */}
        <Link
          href={`/articles/${article.slug}`}
          className="group mt-3.5 block focus:outline-none"
        >
          <h2 className="broadsheet-headline text-2xl font-bold leading-snug text-ink transition group-hover:text-accent sm:text-[1.7rem]">
            {article.title}
          </h2>

          {article.subtitle && (
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted sm:text-base">
              {article.subtitle}
            </p>
          )}

          {article.coverImageUrl && (
            <div className="mt-4 overflow-hidden border border-rule">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={article.coverImageUrl}
                alt={article.title}
                className="max-h-72 w-full object-cover transition duration-300 group-hover:scale-[1.01]"
              />
            </div>
          )}

          {/* Newspaper-style column container displaying the Editor's selected section */}
          <div className="mt-4 border-l-2 border-rule-strong bg-paper/70 py-2.5 pr-3 pl-4">
            {article.feedSectionLabel && (
              <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                {article.feedSectionLabel}
              </p>
            )}
            <p className="broadsheet-body text-[15px] leading-relaxed text-ink/90 sm:text-base">
              {article.feedExcerpt}
            </p>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent group-hover:underline">
              <span>Expand full story</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </Link>

        {/* Social Interactions Footer */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-3 text-xs text-ink-muted">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleVote(1)}
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-medium transition ${
                viewerVote === 1
                  ? "border-ink bg-ink text-paper"
                  : "border-rule bg-paper hover:border-rule-strong hover:text-ink"
              }`}
              aria-pressed={viewerVote === 1}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
              <span>{likes}</span>
            </button>

            <button
              type="button"
              onClick={() => handleVote(-1)}
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-medium transition ${
                viewerVote === -1
                  ? "border-accent bg-accent text-white"
                  : "border-rule bg-paper hover:border-rule-strong hover:text-ink"
              }`}
              aria-pressed={viewerVote === -1}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
              <span>{dislikes}</span>
            </button>

            <Link
              href={`/articles/${article.slug}#comments`}
              className="inline-flex items-center gap-1.5 border border-rule bg-paper px-2.5 py-1 font-medium transition hover:border-rule-strong hover:text-ink"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>{article.commentCount}</span>
              <span className="hidden sm:inline">Comments</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleSubscribe}
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-medium transition ${
                isSubscribed
                  ? "border-priority bg-priority-soft text-priority"
                  : "border-rule bg-paper hover:border-rule-strong hover:text-ink"
              }`}
            >
              {isSubscribed ? (
                <>
                  <BellRing className="h-3.5 w-3.5" />
                  <span>Subscribed</span>
                </>
              ) : (
                <>
                  <BellPlus className="h-3.5 w-3.5" />
                  <span>Subscribe</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1 border border-rule bg-paper px-2.5 py-1 font-medium transition hover:border-rule-strong hover:text-ink"
              title="Copy article link"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{copied ? "Copied" : "Share"}</span>
            </button>

            <button
              type="button"
              onClick={handleReport}
              className="inline-flex items-center gap-1 border border-rule bg-paper px-2 py-1 font-medium transition hover:border-accent hover:text-accent"
              title="Report article"
            >
              <Flag className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
