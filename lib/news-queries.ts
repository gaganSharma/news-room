import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import {
  DEMO_ARTICLES,
  DEMO_EDITORS,
  DEMO_SECTIONS,
  type CommentItem,
  type EditorSummary,
  type FeedArticleItem,
  type FullArticleItem,
  type SectionSummary,
} from "@/lib/demo-data";
import { extractMarkdownFromBodyBlocks } from "@/lib/markdown";
import type { ArticleBlock } from "@/lib/sanitize";

export type FeedSort = "latest" | "top" | "subscribed";

export interface FeedQueryOptions {
  sectionSlug?: string;
  sort?: FeedSort;
  query?: string;
  editorId?: string;
  viewerId?: string | null;
  limit?: number;
}

export interface FeedResult {
  articles: FeedArticleItem[];
  isDemoMode: boolean;
}

export async function getActiveSections(): Promise<SectionSummary[]> {
  if (!isDatabaseConfigured()) {
    return DEMO_SECTIONS;
  }

  try {
    return await prisma.section.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
      },
    });
  } catch {
    return DEMO_SECTIONS;
  }
}

export async function getPublicFeed(
  options: FeedQueryOptions = {}
): Promise<FeedResult> {
  const {
    sectionSlug,
    sort = "latest",
    query,
    editorId,
    viewerId,
    limit = 30,
  } = options;

  if (!isDatabaseConfigured()) {
    return {
      articles: filterDemoFeed({ sectionSlug, sort, query, editorId }),
      isDemoMode: true,
    };
  }

  try {
    let subscribedEditorIds: string[] = [];
    if (viewerId) {
      const subs = await prisma.editorSubscription.findMany({
        where: { subscriberId: viewerId },
        select: { editorId: true },
      });
      subscribedEditorIds = subs.map((s) => s.editorId);
    }

    if (sort === "subscribed" && viewerId && subscribedEditorIds.length === 0) {
      return { articles: [], isDemoMode: false };
    }

    const where = {
      status: "PUBLISHED" as const,
      ...(sectionSlug ? { section: { slug: sectionSlug } } : {}),
      ...(editorId ? { editorId } : {}),
      ...(sort === "subscribed" && viewerId
        ? { editorId: { in: subscribedEditorIds } }
        : {}),
      ...(query?.trim()
        ? {
            OR: [
              { title: { contains: query.trim(), mode: "insensitive" as const } },
              {
                subtitle: {
                  contains: query.trim(),
                  mode: "insensitive" as const,
                },
              },
              {
                feedExcerpt: {
                  contains: query.trim(),
                  mode: "insensitive" as const,
                },
              },
              {
                locality: {
                  contains: query.trim(),
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    };

    const orderBy =
      sort === "top"
        ? [{ isPinned: "desc" as const }, { likeCount: "desc" as const }, { publishedAt: "desc" as const }]
        : [{ isPinned: "desc" as const }, { publishedAt: "desc" as const }];

    const rows = await prisma.article.findMany({
      where,
      orderBy,
      take: limit,
      select: {
        id: true,
        slug: true,
        title: true,
        subtitle: true,
        locality: true,
        feedExcerpt: true,
        feedSectionLabel: true,
        feedDisplayStyle: true,
        coverImageUrl: true,
        isPinned: true,
        likeCount: true,
        dislikeCount: true,
        commentCount: true,
        publishedAt: true,
        createdAt: true,
        section: {
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
          },
        },
        editor: {
          select: {
            id: true,
            name: true,
            image: true,
            bio: true,
            beat: true,
          },
        },
      },
    });

    const voteMap = new Map<string, 1 | -1>();
    if (viewerId && rows.length > 0) {
      const votes = await prisma.articleVote.findMany({
        where: {
          userId: viewerId,
          articleId: { in: rows.map((r) => r.id) },
        },
        select: { articleId: true, value: true },
      });
      for (const v of votes) {
        if (v.value === 1 || v.value === -1) {
          voteMap.set(v.articleId, v.value);
        }
      }
    }

    const subscribedSet = new Set(subscribedEditorIds);

    return {
      articles: rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        subtitle: row.subtitle,
        locality: row.locality,
        feedExcerpt: row.feedExcerpt,
        feedSectionLabel: row.feedSectionLabel,
        feedDisplayStyle: row.feedDisplayStyle,
        coverImageUrl: row.coverImageUrl,
        isPinned: row.isPinned,
        likeCount: row.likeCount,
        dislikeCount: row.dislikeCount,
        commentCount: row.commentCount,
        publishedAt: (row.publishedAt ?? row.createdAt).toISOString(),
        section: row.section,
        editor: row.editor,
        viewerVote: voteMap.get(row.id) ?? 0,
        isSubscribedToEditor: subscribedSet.has(row.editor.id),
      })),
      isDemoMode: false,
    };
  } catch {
    return {
      articles: filterDemoFeed({ sectionSlug, sort, query, editorId }),
      isDemoMode: true,
    };
  }
}

function filterDemoFeed(
  options: Pick<FeedQueryOptions, "sectionSlug" | "sort" | "query" | "editorId">
): FeedArticleItem[] {
  const q = options.query?.trim().toLowerCase();
  const filtered = DEMO_ARTICLES.filter((a) => {
    if (options.sectionSlug && a.section.slug !== options.sectionSlug) {
      return false;
    }
    if (options.editorId && a.editor.id !== options.editorId) {
      return false;
    }
    if (q) {
      const hay = `${a.title} ${a.subtitle ?? ""} ${a.feedExcerpt} ${a.locality}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    if (options.sort === "top") {
      return b.likeCount - a.likeCount;
    }
    return (
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
  });
}

export async function getArticleBySlug(
  slug: string,
  viewerId?: string | null
): Promise<{ article: FullArticleItem | null; isDemoMode: boolean }> {
  if (!isDatabaseConfigured()) {
    return {
      article: DEMO_ARTICLES.find((a) => a.slug === slug) ?? null,
      isDemoMode: true,
    };
  }

  try {
    const row = await prisma.article.findFirst({
      where: {
        slug,
        status: "PUBLISHED",
      },
      include: {
        section: {
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
          },
        },
        editor: {
          select: {
            id: true,
            name: true,
            image: true,
            bio: true,
            beat: true,
            _count: {
              select: { subscribers: true },
            },
          },
        },
        comments: {
          where: { status: "VISIBLE" },
          orderBy: { createdAt: "asc" },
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
        },
      },
    });

    if (!row) {
      return { article: null, isDemoMode: false };
    }

    let viewerVote: 1 | -1 | 0 = 0;
    let isSubscribedToEditor = false;

    if (viewerId) {
      const [vote, sub] = await Promise.all([
        prisma.articleVote.findUnique({
          where: {
            userId_articleId: {
              userId: viewerId,
              articleId: row.id,
            },
          },
          select: { value: true },
        }),
        prisma.editorSubscription.findUnique({
          where: {
            subscriberId_editorId: {
              subscriberId: viewerId,
              editorId: row.editorId,
            },
          },
          select: { id: true },
        }),
      ]);

      if (vote?.value === 1 || vote?.value === -1) {
        viewerVote = vote.value;
      }
      isSubscribedToEditor = Boolean(sub);
    }

    const commentMap = new Map<string, CommentItem>();
    const rootComments: CommentItem[] = [];

    for (const c of row.comments) {
      commentMap.set(c.id, {
        id: c.id,
        articleId: c.articleId,
        parentId: c.parentId,
        body: c.body,
        createdAt: c.createdAt.toISOString(),
        user: c.user,
        replies: [],
      });
    }

    for (const item of commentMap.values()) {
      if (item.parentId && commentMap.has(item.parentId)) {
        commentMap.get(item.parentId)!.replies.push(item);
      } else {
        rootComments.push(item);
      }
    }

    const blocks = Array.isArray(row.bodyBlocks)
      ? (row.bodyBlocks as unknown as ArticleBlock[])
      : [];
    const bodyMarkdown = extractMarkdownFromBodyBlocks(row.bodyBlocks);

    return {
      article: {
        id: row.id,
        slug: row.slug,
        title: row.title,
        subtitle: row.subtitle,
        locality: row.locality,
        feedExcerpt: row.feedExcerpt,
        feedSectionLabel: row.feedSectionLabel,
        feedDisplayStyle: row.feedDisplayStyle,
        coverImageUrl: row.coverImageUrl,
        isPinned: row.isPinned,
        likeCount: row.likeCount,
        dislikeCount: row.dislikeCount,
        commentCount: row.commentCount,
        publishedAt: (row.publishedAt ?? row.createdAt).toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        section: row.section,
        editor: {
          id: row.editor.id,
          name: row.editor.name,
          image: row.editor.image,
          bio: row.editor.bio,
          beat: row.editor.beat,
          subscriberCount: row.editor._count.subscribers,
        },
        viewerVote,
        isSubscribedToEditor,
        bodyBlocks: blocks,
        bodyMarkdown,
        bodyHtml: row.bodyHtml,
        comments: rootComments,
      },
      isDemoMode: false,
    };
  } catch {
    return {
      article: DEMO_ARTICLES.find((a) => a.slug === slug) ?? null,
      isDemoMode: true,
    };
  }
}

export async function getEditorProfile(
  editorId: string,
  viewerId?: string | null
): Promise<{
  editor: EditorSummary | null;
  isSubscribed: boolean;
  articles: FeedArticleItem[];
  isDemoMode: boolean;
}> {
  if (!isDatabaseConfigured()) {
    const demoEditor = DEMO_EDITORS.find((e) => e.id === editorId) ?? null;
    return {
      editor: demoEditor,
      isSubscribed: false,
      articles: demoEditor
        ? filterDemoFeed({ editorId: demoEditor.id })
        : [],
      isDemoMode: true,
    };
  }

  try {
    const editor = await prisma.user.findUnique({
      where: { id: editorId },
      select: {
        id: true,
        name: true,
        image: true,
        bio: true,
        beat: true,
        role: true,
        _count: {
          select: { subscribers: true },
        },
      },
    });

    if (!editor || (editor.role !== "EDITOR" && editor.role !== "ADMIN")) {
      return {
        editor: null,
        isSubscribed: false,
        articles: [],
        isDemoMode: false,
      };
    }

    const [feedResult, sub] = await Promise.all([
      getPublicFeed({ editorId, viewerId }),
      viewerId
        ? prisma.editorSubscription.findUnique({
            where: {
              subscriberId_editorId: {
                subscriberId: viewerId,
                editorId,
              },
            },
            select: { id: true },
          })
        : Promise.resolve(null),
    ]);

    return {
      editor: {
        id: editor.id,
        name: editor.name,
        image: editor.image,
        bio: editor.bio,
        beat: editor.beat,
        subscriberCount: editor._count.subscribers,
      },
      isSubscribed: Boolean(sub),
      articles: feedResult.articles,
      isDemoMode: feedResult.isDemoMode,
    };
  } catch {
    const demoEditor = DEMO_EDITORS.find((e) => e.id === editorId) ?? null;
    return {
      editor: demoEditor,
      isSubscribed: false,
      articles: demoEditor
        ? filterDemoFeed({ editorId: demoEditor.id })
        : [],
      isDemoMode: true,
    };
  }
}

export async function getUnreadNotificationStats(
  userId?: string | null
): Promise<{ unreadCount: number; priorityUnreadCount: number }> {
  if (!userId || !isDatabaseConfigured()) {
    return { unreadCount: 0, priorityUnreadCount: 0 };
  }

  try {
    const [unreadCount, priorityUnreadCount] = await Promise.all([
      prisma.notification.count({
        where: { recipientId: userId, isRead: false },
      }),
      prisma.notification.count({
        where: { recipientId: userId, isRead: false, isPriority: true },
      }),
    ]);

    return { unreadCount, priorityUnreadCount };
  } catch {
    return { unreadCount: 0, priorityUnreadCount: 0 };
  }
}
