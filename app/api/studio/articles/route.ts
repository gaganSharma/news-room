import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { requireActor } from "@/lib/rbac";
import { markdownToSafeHtml, slugify } from "@/lib/sanitize";
import type { StoredMarkdownBody } from "@/lib/markdown";
import { fanOutPriorityArticleNotifications } from "@/lib/notifications";

const createArticleSchema = z.object({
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

    const storedBody: StoredMarkdownBody = {
      format: "markdown",
      markdown: data.bodyMarkdown,
    };
    const bodyHtml = markdownToSafeHtml(data.bodyMarkdown);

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
          feedExcerpt: data.feedExcerpt,
          feedSectionLabel: data.feedSectionLabel?.trim() || null,
          bodyBlocks: storedBody as unknown as object,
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
