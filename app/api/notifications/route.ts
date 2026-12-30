import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { requireActor } from "@/lib/rbac";

const markReadSchema = z.object({
  id: z.string().cuid().optional(),
  markAll: z.boolean().optional(),
});

export async function GET() {
  const { actor, error } = await requireActor();
  if (error) return error;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }

  const notifications = await prisma.notification.findMany({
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
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(req: Request) {
  const { actor, error } = await requireActor();
  if (error) return error;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const raw = await req.json();
  const parsed = markReadSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (parsed.data.markAll) {
    await prisma.notification.updateMany({
      where: { recipientId: actor.id, isRead: false },
      data: { isRead: true },
    });
    return NextResponse.json({ updated: true });
  }

  if (parsed.data.id) {
    await prisma.notification.updateMany({
      where: { id: parsed.data.id, recipientId: actor.id },
      data: { isRead: true },
    });
    return NextResponse.json({ updated: true });
  }

  return NextResponse.json(
    { error: "Provide id or markAll: true" },
    { status: 400 }
  );
}
