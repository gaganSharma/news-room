import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { requireActor } from "@/lib/rbac";

const commentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty")
    .max(2000, "Comment is too long (max 2000 characters)"),
  parentId: z.string().cuid().nullable().optional(),
});

export async function POST(
  req: Request,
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
    const { id: articleId } = await context.params;
    const raw = await req.json();
    const parsed = commentSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid comment" },
        { status: 400 }
      );
    }

    const parentId = parsed.data.parentId ?? null;

    const result = await prisma.$transaction(async (tx) => {
      const article = await tx.article.findFirst({
        where: { id: articleId, status: "PUBLISHED" },
        select: { id: true, title: true },
      });

      if (!article) {
        return { error: "Article not found", status: 404 as const };
      }

      let parentAuthorId: string | null = null;
      if (parentId) {
        const parent = await tx.comment.findFirst({
          where: { id: parentId, articleId, status: "VISIBLE" },
          select: { id: true, userId: true },
        });
        if (!parent) {
          return { error: "Parent comment not found", status: 404 as const };
        }
        parentAuthorId = parent.userId;
      }

      const created = await tx.comment.create({
        data: {
          articleId,
          userId: actor.id,
          parentId,
          body: parsed.data.body,
        },
        select: {
          id: true,
          articleId: true,
          parentId: true,
          body: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              name: true,
              image: true,
              role: true,
            },
          },
        },
      });

      await tx.article.update({
        where: { id: articleId },
        data: { commentCount: { increment: 1 } },
      });

      if (parentAuthorId && parentAuthorId !== actor.id) {
        await tx.notification.create({
          data: {
            recipientId: parentAuthorId,
            actorId: actor.id,
            articleId,
            type: "COMMENT_REPLY",
            title: `${actor.name} replied to your comment`,
            message: parsed.data.body.slice(0, 140),
            isPriority: false,
          },
        });
      }

      return { created };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      {
        comment: {
          ...result.created,
          createdAt: result.created.createdAt.toISOString(),
          replies: [],
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Comment error:", err);
    return NextResponse.json(
      { error: "Unable to post comment" },
      { status: 500 }
    );
  }
}
