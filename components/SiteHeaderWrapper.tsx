import { getCurrentActor } from "@/lib/rbac";
import { getUnreadNotificationStats } from "@/lib/news-queries";
import { formatEditionDate } from "@/lib/time";
import { SiteHeader, type HeaderViewer } from "@/components/SiteHeader";

export async function SiteHeaderWrapper() {
  const actor = await getCurrentActor();
  const editionDate = formatEditionDate();

  let viewer: HeaderViewer | null = null;
  if (actor) {
    const stats = await getUnreadNotificationStats(actor.id);
    viewer = {
      id: actor.id,
      name: actor.name,
      email: actor.email,
      role: actor.role,
      unreadCount: stats.unreadCount,
      priorityUnreadCount: stats.priorityUnreadCount,
    };
  }

  return <SiteHeader editionDate={editionDate} viewer={viewer} />;
}
