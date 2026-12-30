import type { Prisma } from "@prisma/client";

export async function fanOutPriorityArticleNotifications(
  tx: Prisma.TransactionClient,
  params: {
    editorId: string;
    editorName: string;
    articleId: string;
    articleTitle: string;
  }
) {
  const subscribers = await tx.editorSubscription.findMany({
    where: {
      editorId: params.editorId,
      priorityAlerts: true,
    },
    select: { subscriberId: true },
  });

  if (subscribers.length === 0) return 0;

  await tx.notification.createMany({
    data: subscribers
      .filter((s) => s.subscriberId !== params.editorId)
      .map((s) => ({
        recipientId: s.subscriberId,
        actorId: params.editorId,
        articleId: params.articleId,
        type: "PRIORITY_EDITOR_ARTICLE" as const,
        title: `Priority Dispatch from ${params.editorName}`,
        message: params.articleTitle,
        isPriority: true,
      })),
  });

  return subscribers.length;
}
