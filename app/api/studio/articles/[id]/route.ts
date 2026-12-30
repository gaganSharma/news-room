import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { requireActor } from "@/lib/rbac";
import {
  blocksToHtml,
  sanitizeArticleHtml,
  type ArticleBlock,
} from "@/lib/sanitize";
import { fanOutPriorityArticleNotifications } from "@/lib/notifications";

const blockSchema = z.object({
  id: z.string().min(1),
  heading: z.string().max(160).optional(),
  text: z.string().trim().min(1, "Section text cannot be empty").max(15000),
});

const updateArticleSchema = z.object({
  title: z.string().trim().min(5).max(200),
  subtitle: z.string().trim().max(300).optional().nullable(),
  sectionId: z.string().cuid(),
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
  blocks: z.array(blockSchema).min(1),
  selectedFeedBlockId: z.string().optional(),
  feedSectionLabel: z.string().trim().max(120).optional().nullable(),
  feedExcerpt: z.string().trim().min(10).max(1200).optional(),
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
    const blocks: ArticleBlock[] = data.blocks.map((b) => ({
      id: b.id,
      heading: b.heading?.trim() || undefined,
      text: b.text.trim(),
    }));

    const selectedBlock =
      blocks.find((b) => b.id === data.selectedFeedBlockId) ?? blocks[0];
    const resolvedFeedExcerpt = (
      data.feedExcerpt?.trim() || selectedBlock.text
    ).slice(0, 1200);
    const resolvedFeedLabel =
      data.feedSectionLabel?.trim() || selectedBlock.heading || null;

    const bodyHtml = sanitizeArticleHtml(blocksToHtml(blocks));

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
          feedExcerpt: resolvedFeedExcerpt,
          feedSectionLabel: resolvedFeedLabel,
          bodyBlocks: blocks as unknown as object,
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
