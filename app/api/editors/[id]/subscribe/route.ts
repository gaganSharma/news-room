import { NextResponse } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { requireActor } from "@/lib/rbac";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { actor, error } = await requireActor();
  if (error) return error;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured. Set DATABASE_URL in .env." },
      { status: 503 }
    );
  }

  try {
    const { id: editorId } = await context.params;
    if (editorId === actor.id) {
      return NextResponse.json(
        { error: "You cannot subscribe to your own desk" },
        { status: 400 }
      );
    }

    const editor = await prisma.user.findUnique({
      where: { id: editorId },
      select: { id: true, role: true },
    });

    if (!editor || (editor.role !== "EDITOR" && editor.role !== "ADMIN")) {
      return NextResponse.json({ error: "Editor not found" }, { status: 404 });
    }

    const existing = await prisma.editorSubscription.findUnique({
      where: {
        subscriberId_editorId: {
          subscriberId: actor.id,
          editorId,
        },
      },
      select: { id: true },
    });

    let subscribed = false;
    if (existing) {
      await prisma.editorSubscription.delete({ where: { id: existing.id } });
      subscribed = false;
    } else {
      await prisma.editorSubscription.create({
        data: {
          subscriberId: actor.id,
          editorId,
          priorityAlerts: true,
        },
      });
      subscribed = true;
    }

    const subscriberCount = await prisma.editorSubscription.count({
      where: { editorId },
    });

    return NextResponse.json({ subscribed, subscriberCount });
  } catch (err) {
    console.error("Subscribe error:", err);
    return NextResponse.json(
      { error: "Unable to update subscription" },
      { status: 500 }
    );
  }
}
