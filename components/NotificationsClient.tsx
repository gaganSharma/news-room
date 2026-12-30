"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellRing, Check, CheckCheck, MessageSquare, UserMinus } from "lucide-react";
import { formatFullTimestamp, formatRelativeTime } from "@/lib/time";

export interface NotificationRow {
  id: string;
  type: "PRIORITY_EDITOR_ARTICLE" | "COMMENT_REPLY" | "MODERATION_NOTICE";
  title: string;
  message: string;
  isPriority: boolean;
  isRead: boolean;
  createdAt: string;
  article: { slug: string; title: string } | null;
  actor: { id: string; name: string } | null;
}

export interface SubscribedEditorRow {
  editorId: string;
  name: string;
  beat: string | null;
}

interface NotificationsClientProps {
  initialNotifications: NotificationRow[];
  initialSubscriptions: SubscribedEditorRow[];
}

export function NotificationsClient({
  initialNotifications,
  initialSubscriptions,
}: NotificationsClientProps) {
  const router = useRouter();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [subscriptions, setSubscriptions] = useState(initialSubscriptions);

  const priorityAlerts = notifications.filter((n) => n.isPriority);
  const standardAlerts = notifications.filter((n) => !n.isPriority);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  async function markOneRead(id: string) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    router.refresh();
  }

  async function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    router.refresh();
  }

  async function unsubscribe(editorId: string) {
    setSubscriptions((prev) => prev.filter((s) => s.editorId !== editorId));
    await fetch(`/api/editors/${editorId}/subscribe`, { method: "POST" });
    router.refresh();
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
              Reader Alert Center
            </p>
            <h1 className="broadsheet-headline mt-1 text-3xl font-bold text-ink">
              Notifications ({unreadCount} unread)
            </h1>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 border border-rule-strong bg-paper-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:bg-paper-muted"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>Mark all read</span>
            </button>
          )}
        </div>

        {/* Priority Subscribed Editor Alerts */}
        <section>
          <div className="mb-3 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-priority">
            <BellRing className="h-4 w-4" />
            <span>Priority Dispatches From Subscribed Editors</span>
          </div>

          {priorityAlerts.length === 0 ? (
            <div className="border border-dashed border-rule bg-paper-elevated p-6 text-sm text-ink-muted">
              No priority alerts yet. Subscribe to editors on any story to get
              immediate priority notifications when they publish.
            </div>
          ) : (
            <div className="space-y-3">
              {priorityAlerts.map((item) => (
                <div
                  key={item.id}
                  className={`border p-4 transition ${
                    item.isRead
                      ? "border-rule bg-paper-elevated"
                      : "border-priority bg-priority-soft/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="bg-priority px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                          Priority
                        </span>
                        <span className="font-semibold text-ink">
                          {item.title}
                        </span>
                        <time
                          dateTime={item.createdAt}
                          title={formatFullTimestamp(item.createdAt)}
                          className="font-mono text-[11px] text-ink-muted"
                        >
                          {formatRelativeTime(item.createdAt)}
                        </time>
                      </div>

                      {item.article ? (
                        <Link
                          href={`/articles/${item.article.slug}`}
                          onClick={() => {
                            if (!item.isRead) markOneRead(item.id);
                          }}
                          className="broadsheet-headline block text-lg font-bold text-ink hover:text-accent hover:underline"
                        >
                          {item.message}
                        </Link>
                      ) : (
                        <p className="text-sm text-ink">{item.message}</p>
                      )}
                    </div>

                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={() => markOneRead(item.id)}
                        className="shrink-0 border border-rule bg-paper px-2.5 py-1 text-xs font-medium text-ink-muted hover:text-ink"
                        title="Mark as read"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Other Activity */}
        <section>
          <div className="mb-3 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
            <MessageSquare className="h-4 w-4" />
            <span>Replies & Community Activity</span>
          </div>

          {standardAlerts.length === 0 ? (
            <div className="border border-dashed border-rule bg-paper-elevated p-5 text-sm text-ink-muted">
              No comment replies or moderation notices right now.
            </div>
          ) : (
            <div className="space-y-2.5">
              {standardAlerts.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-start justify-between gap-3 border p-4 ${
                    item.isRead
                      ? "border-rule bg-paper-elevated"
                      : "border-rule-strong bg-paper-muted"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-ink">
                        {item.title}
                      </span>
                      <time
                        dateTime={item.createdAt}
                        className="font-mono text-[11px] text-ink-muted"
                      >
                        {formatRelativeTime(item.createdAt)}
                      </time>
                    </div>
                    <p className="mt-1 text-sm text-ink-muted">
                      {item.message}
                    </p>
                    {item.article && (
                      <Link
                        href={`/articles/${item.article.slug}`}
                        className="mt-1.5 inline-block text-xs font-semibold text-accent hover:underline"
                      >
                        Open thread →
                      </Link>
                    )}
                  </div>

                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => markOneRead(item.id)}
                      className="border border-rule bg-paper px-2.5 py-1 text-xs text-ink-muted hover:text-ink"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Subscribed Editors Management */}
      <aside className="lg:col-span-4">
        <div className="border border-rule bg-paper-elevated p-5">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
            Subscribed Editors ({subscriptions.length})
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            You receive priority alerts whenever these journalists publish a new
            dispatch.
          </p>

          {subscriptions.length === 0 ? (
            <p className="mt-4 text-xs text-ink-muted">
              You are not subscribed to any editors yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-rule">
              {subscriptions.map((sub) => (
                <li
                  key={sub.editorId}
                  className="flex items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <Link
                      href={`/editors/${sub.editorId}`}
                      className="text-sm font-semibold text-ink hover:text-accent hover:underline"
                    >
                      {sub.name}
                    </Link>
                    <p className="text-xs text-ink-muted">
                      {sub.beat ?? "Local Correspondent"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => unsubscribe(sub.editorId)}
                    className="inline-flex items-center gap-1 border border-rule px-2 py-1 text-xs text-ink-muted hover:border-accent hover:text-accent"
                    title="Unsubscribe"
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
