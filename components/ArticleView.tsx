"use client";

import Link from "next/link";
import { useState } from "react";
import {
  BellPlus,
  BellRing,
  Flag,
  MapPin,
  MessageSquare,
  Share2,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import type { CommentItem, FullArticleItem } from "@/lib/demo-data";
import { formatFullTimestamp, formatRelativeTime } from "@/lib/time";
import { useAuthPrompt } from "@/components/AuthPromptContext";

interface ArticleViewProps {
  article: FullArticleItem;
  isAuthenticated: boolean;
  isDemoMode?: boolean;
  inModal?: boolean;
}

export function ArticleView({
  article,
  isAuthenticated,
  isDemoMode = false,
  inModal = false,
}: ArticleViewProps) {
  const { openAuthPrompt } = useAuthPrompt();
  const [likes, setLikes] = useState(article.likeCount);
  const [dislikes, setDislikes] = useState(article.dislikeCount);
  const [viewerVote, setViewerVote] = useState<1 | -1 | 0>(article.viewerVote);
  const [isSubscribed, setIsSubscribed] = useState(
    article.isSubscribedToEditor
  );
  const [subscriberCount, setSubscriberCount] = useState(
    article.editor.subscriberCount ?? 0
  );
  const [copied, setCopied] = useState(false);

  // Comments & Report states (full persistence wired in Phase 3)
  const [comments, setComments] = useState<CommentItem[]>(article.comments);
  const [commentCount, setCommentCount] = useState(article.commentCount);
  const [commentBody, setCommentBody] = useState("");
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState<
    "MISINFORMATION" | "SPAM" | "HARASSMENT" | "INAPPROPRIATE" | "OTHER"
  >("MISINFORMATION");
  const [reportDetails, setReportDetails] = useState("");
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  async function handleVote(value: 1 | -1) {
    if (!isAuthenticated) {
      openAuthPrompt(
        value === 1 ? "like" : "dislike",
        `/articles/${article.slug}`
      );
      return;
    }

    const prevVote = viewerVote;
    const prevLikes = likes;
    const prevDislikes = dislikes;

    const nextVote: 1 | -1 | 0 = prevVote === value ? 0 : value;
    setViewerVote(nextVote);
    setLikes(prevLikes + (nextVote === 1 ? 1 : 0) - (prevVote === 1 ? 1 : 0));
    setDislikes(
      prevDislikes + (nextVote === -1 ? 1 : 0) - (prevVote === -1 ? 1 : 0)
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
      openAuthPrompt("subscribe", `/articles/${article.slug}`);
      return;
    }

    const prev = isSubscribed;
    setIsSubscribed(!prev);
    setSubscriberCount((c) => Math.max(0, c + (prev ? -1 : 1)));

    try {
      const res = await fetch(`/api/editors/${article.editor.id}/subscribe`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Subscribe failed");
      const data = await res.json();
      setIsSubscribed(Boolean(data.subscribed));
      if (typeof data.subscriberCount === "number") {
        setSubscriberCount(data.subscriberCount);
      }
    } catch {
      setIsSubscribed(prev);
      setSubscriberCount((c) => Math.max(0, c + (prev ? 1 : -1)));
    }
  }

  async function submitComment(body: string, parentId: string | null) {
    if (!isAuthenticated) {
      openAuthPrompt("comment", `/articles/${article.slug}#comments`);
      return;
    }
    const trimmed = body.trim();
    if (!trimmed) return;

    setSubmittingComment(true);
    setCommentError(null);

    try {
      const res = await fetch(`/api/articles/${article.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: trimmed, parentId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCommentError(data.error ?? "Unable to post comment");
        return;
      }

      const created: CommentItem = data.comment;
      if (parentId) {
        setComments((prev) => insertReply(prev, parentId, created));
        setReplyingToId(null);
        setReplyBody("");
      } else {
        setComments((prev) => [...prev, created]);
        setCommentBody("");
      }
      setCommentCount((c) => c + 1);
    } catch {
      setCommentError("Network error while posting comment");
    } finally {
      setSubmittingComment(false);
    }
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthenticated) {
      openAuthPrompt("report", `/articles/${article.slug}#report`);
      return;
    }
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "ARTICLE",
          articleId: article.id,
          reason: reportReason,
          details: reportDetails.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReportStatus(data.error ?? "Could not submit report.");
        return;
      }
      setReportStatus("Report submitted to the moderation team. Thank you.");
      setReportDetails("");
      setShowReportForm(false);
    } catch {
      setReportStatus("Unable to submit report right now.");
    }
  }

  async function handleShare() {
    const url = `${window.location.origin}/articles/${article.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  return (
    <article
      className={`bg-paper-elevated ${
        inModal ? "p-6 sm:p-8" : "border border-rule p-6 sm:p-10"
      }`}
    >
      {/* Dateline & Section */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule pb-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/?section=${article.section.slug}`}
            className="bg-paper-muted px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent hover:underline"
          >
            {article.section.name}
          </Link>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted">
            <MapPin className="h-3.5 w-3.5" />
            {article.locality}
          </span>
        </div>

        <time
          dateTime={article.publishedAt}
          className="font-mono text-xs text-ink-muted"
        >
          Published {formatFullTimestamp(article.publishedAt)} (
          {formatRelativeTime(article.publishedAt)})
        </time>
      </div>

      {/* Headline & Deck */}
      <h1 className="broadsheet-headline mt-5 text-3xl font-bold leading-tight text-ink sm:text-4xl">
        {article.title}
      </h1>
      {article.subtitle && (
        <p className="mt-3 text-lg leading-relaxed text-ink-muted">
          {article.subtitle}
        </p>
      )}

      {/* Editor Byline & Subscribe Strip */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-rule bg-paper/60 px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-ink">
            By{" "}
            <Link
              href={`/editors/${article.editor.id}`}
              className="underline-offset-2 hover:text-accent hover:underline"
            >
              {article.editor.name}
            </Link>
          </p>
          <p className="text-xs text-ink-muted">
            {article.editor.beat ?? "Local Desk Correspondent"} ·{" "}
            {subscriberCount} subscribers
          </p>
        </div>

        <button
          type="button"
          onClick={handleSubscribe}
          className={`inline-flex items-center gap-2 border px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
            isSubscribed
              ? "border-priority bg-priority-soft text-priority"
              : "border-rule-strong bg-ink text-paper hover:opacity-90"
          }`}
        >
          {isSubscribed ? (
            <>
              <BellRing className="h-3.5 w-3.5" />
              <span>Subscribed (Priority Alerts On)</span>
            </>
          ) : (
            <>
              <BellPlus className="h-3.5 w-3.5" />
              <span>Subscribe to Editor</span>
            </>
          )}
        </button>
      </div>

      {article.coverImageUrl && (
        <div className="mt-6 overflow-hidden border border-rule">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={article.coverImageUrl}
            alt={article.title}
            className="max-h-[440px] w-full object-cover"
          />
        </div>
      )}

      {/* Full Article Body */}
      <div className="broadsheet-body mt-7 space-y-6 text-lg leading-relaxed text-ink">
        {article.bodyBlocks && article.bodyBlocks.length > 0 ? (
          article.bodyBlocks.map((block) => (
            <section key={block.id} className="space-y-2">
              {block.heading && (
                <h2 className="broadsheet-headline pt-2 text-2xl font-bold text-ink">
                  {block.heading}
                </h2>
              )}
              {block.text
                .split(/\n{2,}/)
                .map((p) => p.trim())
                .filter(Boolean)
                .map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
            </section>
          ))
        ) : (
          <div
            className="space-y-4"
            dangerouslySetInnerHTML={{ __html: article.bodyHtml }}
          />
        )}
      </div>

      {/* Article Action Toolbar */}
      <div
        id="report"
        className="mt-8 flex flex-wrap items-center justify-between gap-3 border-y border-rule py-3.5 text-sm"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleVote(1)}
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold transition ${
              viewerVote === 1
                ? "border-ink bg-ink text-paper"
                : "border-rule bg-paper text-ink hover:border-rule-strong"
            }`}
          >
            <ThumbsUp className="h-4 w-4" />
            <span>Like ({likes})</span>
          </button>

          <button
            type="button"
            onClick={() => handleVote(-1)}
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold transition ${
              viewerVote === -1
                ? "border-accent bg-accent text-white"
                : "border-rule bg-paper text-ink hover:border-rule-strong"
            }`}
          >
            <ThumbsDown className="h-4 w-4" />
            <span>Dislike ({dislikes})</span>
          </button>

          <a
            href="#comments"
            className="inline-flex items-center gap-1.5 border border-rule bg-paper px-3 py-1.5 text-xs font-semibold text-ink hover:border-rule-strong"
          >
            <MessageSquare className="h-4 w-4" />
            <span>{commentCount} Comments</span>
          </a>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 border border-rule bg-paper px-3 py-1.5 text-xs font-semibold text-ink hover:border-rule-strong"
          >
            <Share2 className="h-4 w-4" />
            <span>{copied ? "Link Copied" : "Share"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!isAuthenticated) {
                openAuthPrompt("report", `/articles/${article.slug}#report`);
                return;
              }
              setShowReportForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 border border-rule bg-paper px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-accent hover:text-accent"
          >
            <Flag className="h-4 w-4" />
            <span>Report</span>
          </button>
        </div>
      </div>

      {reportStatus && (
        <p className="mt-3 border border-rule bg-paper px-3 py-2 text-xs text-ink">
          {reportStatus}
        </p>
      )}

      {showReportForm && (
        <form
          onSubmit={submitReport}
          className="mt-4 space-y-3 border border-accent/40 bg-accent-soft/40 p-4"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-accent">
            Report this article to admins
          </p>
          <select
            value={reportReason}
            onChange={(e) =>
              setReportReason(e.target.value as typeof reportReason)
            }
            className="w-full border border-rule bg-paper-elevated px-3 py-2 text-sm text-ink"
          >
            <option value="MISINFORMATION">Inaccurate or Misleading</option>
            <option value="SPAM">Spam or Promotional</option>
            <option value="HARASSMENT">Harassment or Abuse</option>
            <option value="INAPPROPRIATE">Inappropriate Content</option>
            <option value="OTHER">Other Issue</option>
          </select>
          <textarea
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            rows={2}
            placeholder="Optional context for our moderators..."
            className="w-full border border-rule bg-paper-elevated px-3 py-2 text-sm text-ink"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowReportForm(false)}
              className="border border-rule px-3 py-1.5 text-xs font-semibold text-ink-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-accent px-3 py-1.5 text-xs font-semibold text-white"
            >
              Submit Report
            </button>
          </div>
        </form>
      )}

      {/* Neighborhood Comments Section */}
      <section id="comments" className="mt-8">
        <h2 className="broadsheet-headline text-2xl font-bold text-ink">
          Community Discussion ({commentCount})
        </h2>

        {isDemoMode && (
          <p className="mt-2 text-xs text-ink-muted">
            Demo edition preview — connect PostgreSQL in <code>.env</code> to
            persist new comments and votes.
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitComment(commentBody, null);
          }}
          className="mt-4 space-y-2.5"
        >
          <textarea
            value={commentBody}
            onChange={(e) => setCommentBody(e.target.value)}
            onFocus={() => {
              if (!isAuthenticated) {
                openAuthPrompt("comment", `/articles/${article.slug}#comments`);
              }
            }}
            rows={3}
            placeholder={
              isAuthenticated
                ? "Share your perspective with neighbors..."
                : "Sign in to join the conversation..."
            }
            className="w-full border border-rule bg-paper p-3 text-sm text-ink placeholder:text-ink-muted focus:border-rule-strong focus:outline-none"
          />
          {commentError && (
            <p className="text-xs text-accent">{commentError}</p>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submittingComment}
              className="bg-ink px-4 py-2 text-xs font-semibold uppercase tracking-wider text-paper transition hover:opacity-90 disabled:opacity-50"
            >
              {submittingComment ? "Posting..." : "Post Comment"}
            </button>
          </div>
        </form>

        <div className="mt-6 space-y-4">
          {comments.length === 0 ? (
            <p className="border border-dashed border-rule p-4 text-center text-sm text-ink-muted">
              No comments yet. Be the first neighbor to weigh in.
            </p>
          ) : (
            comments.map((comment) => (
              <CommentThread
                key={comment.id}
                comment={comment}
                depth={0}
                isAuthenticated={isAuthenticated}
                replyingToId={replyingToId}
                replyBody={replyBody}
                onStartReply={(id) => {
                  if (!isAuthenticated) {
                    openAuthPrompt(
                      "comment",
                      `/articles/${article.slug}#comments`
                    );
                    return;
                  }
                  setReplyingToId(id === replyingToId ? null : id);
                  setReplyBody("");
                }}
                onReplyBodyChange={setReplyBody}
                onSubmitReply={(parentId) => submitComment(replyBody, parentId)}
                onReportComment={async (commentId) => {
                  if (!isAuthenticated) {
                    openAuthPrompt(
                      "report",
                      `/articles/${article.slug}#comments`
                    );
                    return;
                  }
                  await fetch("/api/reports", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      targetType: "COMMENT",
                      commentId,
                      reason: "INAPPROPRIATE",
                    }),
                  });
                  setReportStatus(
                    "Comment reported to the moderation team. Thank you."
                  );
                }}
              />
            ))
          )}
        </div>
      </section>
    </article>
  );
}

function CommentThread({
  comment,
  depth,
  isAuthenticated,
  replyingToId,
  replyBody,
  onStartReply,
  onReplyBodyChange,
  onSubmitReply,
  onReportComment,
}: {
  comment: CommentItem;
  depth: number;
  isAuthenticated: boolean;
  replyingToId: string | null;
  replyBody: string;
  onStartReply: (id: string) => void;
  onReplyBodyChange: (val: string) => void;
  onSubmitReply: (parentId: string) => void;
  onReportComment: (commentId: string) => void;
}) {
  return (
    <div
      className={
        depth > 0 ? "mt-3 border-l-2 border-rule pl-4" : "border border-rule bg-paper p-4"
      }
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-ink">{comment.user.name}</span>
          {comment.user.role !== "READER" && (
            <span className="bg-paper-muted px-1.5 py-0.5 font-mono text-[10px] uppercase text-accent">
              {comment.user.role}
            </span>
          )}
          <span className="text-ink-muted">·</span>
          <time
            dateTime={comment.createdAt}
            title={formatFullTimestamp(comment.createdAt)}
            className="font-mono text-[11px] text-ink-muted"
          >
            {formatRelativeTime(comment.createdAt)}
          </time>
        </div>

        <button
          type="button"
          onClick={() => onReportComment(comment.id)}
          className="text-ink-muted hover:text-accent"
          title="Report comment"
        >
          <Flag className="h-3 w-3" />
        </button>
      </div>

      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink">
        {comment.body}
      </p>

      {depth < 3 && (
        <button
          type="button"
          onClick={() => onStartReply(comment.id)}
          className="mt-2 text-xs font-semibold text-ink-muted hover:text-accent"
        >
          {replyingToId === comment.id ? "Cancel reply" : "Reply"}
        </button>
      )}

      {replyingToId === comment.id && isAuthenticated && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitReply(comment.id);
          }}
          className="mt-2.5 space-y-2"
        >
          <textarea
            value={replyBody}
            onChange={(e) => onReplyBodyChange(e.target.value)}
            rows={2}
            placeholder="Write a reply..."
            className="w-full border border-rule bg-paper-elevated p-2 text-sm text-ink focus:border-rule-strong focus:outline-none"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-ink px-3 py-1 text-xs font-semibold text-paper"
            >
              Post Reply
            </button>
          </div>
        </form>
      )}

      {comment.replies.length > 0 && (
        <div className="mt-2 space-y-2">
          {comment.replies.map((reply) => (
            <CommentThread
              key={reply.id}
              comment={reply}
              depth={depth + 1}
              isAuthenticated={isAuthenticated}
              replyingToId={replyingToId}
              replyBody={replyBody}
              onStartReply={onStartReply}
              onReplyBodyChange={onReplyBodyChange}
              onSubmitReply={onSubmitReply}
              onReportComment={onReportComment}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function insertReply(
  list: CommentItem[],
  parentId: string,
  reply: CommentItem
): CommentItem[] {
  return list.map((item) => {
    if (item.id === parentId) {
      return { ...item, replies: [...item.replies, reply] };
    }
    if (item.replies.length > 0) {
      return { ...item, replies: insertReply(item.replies, parentId, reply) };
    }
    return item;
  });
}
