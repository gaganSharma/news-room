import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { requireActor } from "@/lib/rbac";

const voteSchema = z.object({
  value: z.union([z.literal(1), z.literal(-1)]),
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
    const parsed = voteSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid vote value" }, { status: 400 });
    }

    const value = parsed.data.value;

    const result = await prisma.$transaction(async (tx) => {
      const article = await tx.article.findFirst({
        where: { id: articleId, status: "PUBLISHED" },
        select: { id: true, likeCount: true, dislikeCount: true },
      });

      if (!article) {
        return null;
      }

      const existing = await tx.articleVote.findUnique({
        where: {
          userId_articleId: {
            userId: actor.id,
            articleId,
          },
        },
      });

      let likeDelta = 0;
      let dislikeDelta = 0;
      let viewerVote: 1 | -1 | 0 = value;

      if (!existing) {
        await tx.articleVote.create({
          data: { userId: actor.id, articleId, value },
        });
        if (value === 1) likeDelta = 1;
        else dislikeDelta = 1;
      } else if (existing.value === value) {
        await tx.articleVote.delete({ where: { id: existing.id } });
        viewerVote = 0;
        if (value === 1) likeDelta = -1;
        else dislikeDelta = -1;
      } else {
        await tx.articleVote.update({
          where: { id: existing.id },
          data: { value },
        });
        if (value === 1) {
          likeDelta = 1;
          dislikeDelta = -1;
        } else {
          likeDelta = -1;
          dislikeDelta = 1;
        }
      }

      const updated = await tx.article.update({
        where: { id: articleId },
        data: {
          likeCount: Math.max(0, article.likeCount + likeDelta),
          dislikeCount: Math.max(0, article.dislikeCount + dislikeDelta),
        },
        select: {
          likeCount: true,
          dislikeCount: true,
        },
      });

      return { ...updated, viewerVote };
    });

    if (!result) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("Vote error:", err);
    return NextResponse.json(
      { error: "Unable to record vote" },
      { status: 500 }
    );
  }
}
