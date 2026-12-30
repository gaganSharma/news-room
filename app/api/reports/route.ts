import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { requireActor } from "@/lib/rbac";

const reportSchema = z.object({
  targetType: z.enum(["ARTICLE", "COMMENT"]),
  articleId: z.string().cuid().optional(),
  commentId: z.string().cuid().optional(),
  reason: z.enum([
    "MISINFORMATION",
    "SPAM",
    "HARASSMENT",
    "INAPPROPRIATE",
    "OTHER",
  ]),
  details: z.string().trim().max(1000).optional(),
});

export async function POST(req: Request) {
  const { actor, error } = await requireActor();
  if (error) return error;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured. Set DATABASE_URL in .env." },
      { status: 503 }
    );
  }

  try {
    const raw = await req.json();
    const parsed = reportSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid report payload" },
        { status: 400 }
      );
    }

    const { targetType, articleId, commentId, reason, details } = parsed.data;

    if (targetType === "ARTICLE" && !articleId) {
      return NextResponse.json(
        { error: "articleId is required for article reports" },
        { status: 400 }
      );
    }
    if (targetType === "COMMENT" && !commentId) {
      return NextResponse.json(
        { error: "commentId is required for comment reports" },
        { status: 400 }
      );
    }

    if (targetType === "ARTICLE" && articleId) {
      const exists = await prisma.article.findUnique({
        where: { id: articleId },
        select: { id: true },
      });
      if (!exists) {
        return NextResponse.json({ error: "Article not found" }, { status: 404 });
      }
      const dup = await prisma.report.findFirst({
        where: {
          reporterId: actor.id,
          targetType: "ARTICLE",
          articleId,
          status: "OPEN",
        },
        select: { id: true },
      });
      if (dup) {
        return NextResponse.json(
          { error: "You already have an open report for this article" },
          { status: 409 }
        );
      }
    }

    if (targetType === "COMMENT" && commentId) {
      const exists = await prisma.comment.findUnique({
        where: { id: commentId },
        select: { id: true },
      });
      if (!exists) {
        return NextResponse.json({ error: "Comment not found" }, { status: 404 });
      }
      const dup = await prisma.report.findFirst({
        where: {
          reporterId: actor.id,
          targetType: "COMMENT",
          commentId,
          status: "OPEN",
        },
        select: { id: true },
      });
      if (dup) {
        return NextResponse.json(
          { error: "You already have an open report for this comment" },
          { status: 409 }
        );
      }
    }

    const report = await prisma.report.create({
      data: {
        reporterId: actor.id,
        targetType,
        articleId: targetType === "ARTICLE" ? articleId : null,
        commentId: targetType === "COMMENT" ? commentId : null,
        reason,
        details: details ?? null,
      },
      select: { id: true, status: true, createdAt: true },
    });

    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    console.error("Report error:", err);
    return NextResponse.json(
      { error: "Unable to submit report" },
      { status: 500 }
    );
  }
}
