import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { requireActor } from "@/lib/rbac";
import { markdownToSafeHtml } from "@/lib/sanitize";
import type { StoredMarkdownBody } from "@/lib/markdown";
import { fanOutPriorityArticleNotifications } from "@/lib/notifications";

const updateArticleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Headline must be at least 5 characters")
    .max(200),
  subtitle: z.string().trim().max(300).optional().nullable(),
  sectionId: z.string().cuid("Please choose a valid news section"),
  locality: z.string().trim().min(2).max(80).default("Citywide"),
  coverImageUrl: z
    .string()
    .trim()
    .url("Cover image must be a valid URL")
    .optional()
    .or(z.literal(""))
    .nullable(),
  feedDisplayStyle: z
    .enum(["STANDARD", "LEAD_PHOTO", "BREAKING_DISPATCH"])
    .default("STANDARD"),
  bodyMarkdown: z
    .string()
    .trim()
    .min(20, "Article body must be at least 20 characters")
    .max(100000, "Article body is too long"),
  feedSectionLabel: z.string().trim().max(120).optional().nullable(),
  feedExcerpt: z
    .string()
    .trim()
    .min(
      10,
      "Please enter a summary section (at least 10 characters) to display on the news feed"
    )
    .max(1200, "Feed summary section must be at most 1200 characters"),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { actor, error } = await requireActor(["EDITOR", "ADMIN"]);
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
    const parsed = updateArticleSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid article data" },
        { status: 400 }
      );
    }

    const existing = await prisma.article.findUnique({
      where: { id },
      select: {
        id: true,
        editorId: true,
        publishedAt: true,
        status: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    if (existing.editorId !== actor.id && actor.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const data = parsed.data;
    const storedBody: StoredMarkdownBody = {
      format: "markdown",
      markdown: data.bodyMarkdown,
    };
    const bodyHtml = markdownToSafeHtml(data.bodyMarkdown);

    const firstTimePublishing =
      data.status === "PUBLISHED" && existing.publishedAt === null;

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.article.update({
        where: { id },
        data: {
          title: data.title,
          subtitle: data.subtitle?.trim() || null,
          sectionId: data.sectionId,
          locality: data.locality,
          coverImageUrl: data.coverImageUrl?.trim() || null,
          feedDisplayStyle: data.feedDisplayStyle,
          feedExcerpt: data.feedExcerpt,
          feedSectionLabel: data.feedSectionLabel?.trim() || null,
          bodyBlocks: storedBody as unknown as object,
          bodyHtml,
          status: data.status,
          publishedAt: firstTimePublishing ? new Date() : existing.publishedAt,
        },
        select: {
          id: true,
          slug: true,
          title: true,
          status: true,
          publishedAt: true,
        },
      });

      if (firstTimePublishing) {
        await fanOutPriorityArticleNotifications(tx, {
          editorId: existing.editorId,
          editorName: actor.name,
          articleId: saved.id,
          articleTitle: saved.title,
        });
      }

      return saved;
    });

    return NextResponse.json({ article: updated });
  } catch (err) {
    console.error("Update article error:", err);
    return NextResponse.json(
      { error: "Unable to update article" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { actor, error } = await requireActor(["EDITOR", "ADMIN"]);
  if (error) return error;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const existing = await prisma.article.findUnique({
    where: { id },
    select: { id: true, editorId: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }
  if (existing.editorId !== actor.id && actor.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.article.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
