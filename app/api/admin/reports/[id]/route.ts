import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { requireActor } from "@/lib/rbac";

const resolveSchema = z.object({
  action: z.enum(["DISMISS", "HIDE_CONTENT"]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { actor, error } = await requireActor(["ADMIN"]);
  if (error) return error;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  try {
    const { id } = await context.params;
    const raw = await req.json();
    const parsed = resolveSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const report = await tx.report.findUnique({
        where: { id },
        select: {
          id: true,
          targetType: true,
          articleId: true,
          commentId: true,
        },
      });

      if (!report) return null;

      if (parsed.data.action === "HIDE_CONTENT") {
        if (report.targetType === "ARTICLE" && report.articleId) {
          await tx.article.update({
            where: { id: report.articleId },
            data: { status: "HIDDEN", isPinned: false },
          });
        } else if (report.targetType === "COMMENT" && report.commentId) {
          await tx.comment.update({
            where: { id: report.commentId },
            data: { status: "HIDDEN_BY_ADMIN" },
          });
        }
      }

      return tx.report.update({
        where: { id },
        data: {
          status:
            parsed.data.action === "HIDE_CONTENT"
              ? "CONTENT_HIDDEN"
              : "DISMISSED",
          reviewedById: actor.id,
          resolvedAt: new Date(),
        },
        select: { id: true, status: true, resolvedAt: true },
      });
    });

    if (!updated) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    return NextResponse.json({ report: updated });
  } catch (err) {
    console.error("Resolve report error:", err);
    return NextResponse.json(
      { error: "Unable to resolve report" },
      { status: 500 }
    );
  }
}
