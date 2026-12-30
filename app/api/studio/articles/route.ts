import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { requireActor } from "@/lib/rbac";
import {
  blocksToHtml,
  sanitizeArticleHtml,
  slugify,
  type ArticleBlock,
} from "@/lib/sanitize";
import { fanOutPriorityArticleNotifications } from "@/lib/notifications";

const blockSchema = z.object({
  id: z.string().min(1),
  heading: z.string().max(160).optional(),
  text: z.string().trim().min(1, "Section text cannot be empty").max(15000),
});

const createArticleSchema = z.object({
  title: z.string().trim().min(5, "Headline must be at least 5 characters").max(200),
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
  blocks: z.array(blockSchema).min(1, "Article must have at least one section"),
  selectedFeedBlockId: z.string().optional(),
  feedSectionLabel: z.string().trim().max(120).optional().nullable(),
  feedExcerpt: z.string().trim().min(10, "Feed excerpt must be at least 10 characters").max(1200).optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
});

export async function GET() {
  const { actor, error } = await requireActor(["EDITOR", "ADMIN"]);
  if (error) return error;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ articles: [] });
  }

  const articles = await prisma.article.findMany({
    where: actor.role === "ADMIN" ? {} : { editorId: actor.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      locality: true,
      likeCount: true,
      dislikeCount: true,
      commentCount: true,
      publishedAt: true,
      updatedAt: true,
      section: { select: { id: true, name: true, slug: true } },
    },
  });

  return NextResponse.json({ articles });
}

export async function POST(req: Request) {
  const { actor, error } = await requireActor(["EDITOR", "ADMIN"]);
  if (error) return error;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured. Set DATABASE_URL in .env." },
      { status: 503 }
    );
  }

  try {
    const raw = await req.json();
    const parsed = createArticleSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid article data" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const section = await prisma.section.findUnique({
      where: { id: data.sectionId },
      select: { id: true },
    });
    if (!section) {
      return NextResponse.json(
        { error: "Selected section does not exist" },
        { status: 404 }
      );
    }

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

    const baseSlug = slugify(data.title) || "local-dispatch";
    const existingSlug = await prisma.article.findUnique({
      where: { slug: baseSlug },
      select: { id: true },
    });
    const slug = existingSlug
      ? `${baseSlug}-${Date.now().toString(36).slice(-5)}`
      : baseSlug;

    const isPublishing = data.status === "PUBLISHED";

    const article = await prisma.$transaction(async (tx) => {
      const created = await tx.article.create({
        data: {
          slug,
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
          publishedAt: isPublishing ? new Date() : null,
          editorId: actor.id,
        },
        select: {
          id: true,
          slug: true,
          title: true,
          status: true,
          publishedAt: true,
        },
      });

      if (isPublishing) {
        await fanOutPriorityArticleNotifications(tx, {
          editorId: actor.id,
          editorName: actor.name,
          articleId: created.id,
          articleTitle: created.title,
        });
      }

      return created;
    });

    return NextResponse.json({ article }, { status: 201 });
  } catch (err) {
    console.error("Create article error:", err);
    return NextResponse.json(
      { error: "Unable to save article" },
      { status: 500 }
    );
  }
}
