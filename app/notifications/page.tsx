import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/rbac";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { NotificationsClient } from "@/components/NotificationsClient";

async function NotificationsContent() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login?callbackUrl=/notifications");

  if (!isDatabaseConfigured()) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="border border-priority/40 bg-priority-soft p-6 text-sm text-ink">
          Configure <code>DATABASE_URL</code> in <code>.env</code> to view live
          notifications.
        </div>
      </div>
    );
  }

  const [notifications, subscriptions] = await Promise.all([
    prisma.notification.findMany({
      where: { recipientId: actor.id },
      orderBy: [
        { isPriority: "desc" },
        { isRead: "asc" },
        { createdAt: "desc" },
      ],
      take: 50,
      select: {
        id: true,
        type: true,
        title: true,
        message: true,
        isPriority: true,
        isRead: true,
        createdAt: true,
        article: { select: { slug: true, title: true } },
        actor: { select: { id: true, name: true } },
      },
    }),
    prisma.editorSubscription.findMany({
      where: { subscriberId: actor.id },
      orderBy: { createdAt: "desc" },
      select: {
        editorId: true,
        editor: {
          select: { name: true, beat: true },
        },
      },
    }),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <NotificationsClient
        initialNotifications={notifications.map((n) => ({
          ...n,
          createdAt: n.createdAt.toISOString(),
        }))}
        initialSubscriptions={subscriptions.map((s) => ({
          editorId: s.editorId,
          name: s.editor.name,
          beat: s.editor.beat,
        }))}
      />
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <main>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-ink-muted">
            Loading notifications...
          </div>
        }
      >
        <NotificationsContent />
      </Suspense>
    </main>
  );
}
