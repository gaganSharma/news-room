import { PrismaClient, Role, ArticleStatus, FeedDisplayStyle } from "@prisma/client";
import bcrypt from "bcryptjs";
import { blocksToHtml, type ArticleBlock } from "../lib/sanitize";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Newsroom123!", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@civicchronicle.local" },
    update: {},
    create: {
      name: "Elena Vance",
      email: "admin@civicchronicle.local",
      passwordHash,
      role: Role.ADMIN,
      bio: "Managing Editor & Platform Administrator at Civic Chronicle.",
      beat: "Editorial Operations",
    },
  });

  const editorMaya = await prisma.user.upsert({
    where: { email: "maya@civicchronicle.local" },
    update: {},
    create: {
      name: "Maya Lin",
      email: "maya@civicchronicle.local",
      passwordHash,
      role: Role.EDITOR,
      bio: "Senior City Hall & Transit correspondent covering municipal budgets and urban planning.",
      beat: "City Hall & Transit",
    },
  });

  const editorMarcus = await prisma.user.upsert({
    where: { email: "marcus@civicchronicle.local" },
    update: {},
    create: {
      name: "Marcus Thorne",
      email: "marcus@civicchronicle.local",
      passwordHash,
      role: Role.EDITOR,
      bio: "Investigative reporter focused on public schools, neighborhood commerce, and local safety.",
      beat: "Schools & Neighborhoods",
    },
  });

  const readerAlex = await prisma.user.upsert({
    where: { email: "reader@civicchronicle.local" },
    update: {},
    create: {
      name: "Alex Rivera",
      email: "reader@civicchronicle.local",
      passwordHash,
      role: Role.READER,
      bio: "Downtown resident following local transit and school board news.",
    },
  });

  const sectionsData = [
    { name: "City Hall", slug: "city-hall", description: "Municipal policy, budgets, and council decisions.", sortOrder: 1 },
    { name: "Transit & Streets", slug: "transit", description: "Buses, bike lanes, roadwork, and commuter updates.", sortOrder: 2 },
    { name: "Schools & Youth", slug: "schools", description: "District board votes, campuses, and youth programs.", sortOrder: 3 },
    { name: "Local Business", slug: "business", description: "Main street openings, markets, and neighborhood jobs.", sortOrder: 4 },
    { name: "Public Safety", slug: "safety", description: "Emergency alerts, neighborhood watch, and infrastructure.", sortOrder: 5 },
    { name: "Community & Arts", slug: "community", description: "Events, culture, parks, and local voices.", sortOrder: 6 },
  ];

  const sections = new Map<string, string>();
  for (const s of sectionsData) {
    const record = await prisma.section.upsert({
      where: { slug: s.slug },
      update: { name: s.name, description: s.description, sortOrder: s.sortOrder },
      create: s,
    });
    sections.set(s.slug, record.id);
  }

  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000);

  const sampleArticles: Array<{
    slug: string;
    title: string;
    subtitle: string;
    locality: string;
    sectionSlug: string;
    editorId: string;
    feedDisplayStyle: FeedDisplayStyle;
    isPinned: boolean;
    publishedAt: Date;
    blocks: ArticleBlock[];
    selectedBlockIndex: number;
    feedSectionLabel: string;
  }> = [
    {
      slug: "downtown-light-rail-night-service-approved",
      title: "City Council Unanimously Approves Late-Night Light Rail Expansion Through 2027",
      subtitle: "Service between Riverfront Station and Northgate will run until 1:30 AM on Fridays and Saturdays starting next month.",
      locality: "Downtown & Northgate",
      sectionSlug: "transit",
      editorId: editorMaya.id,
      feedDisplayStyle: FeedDisplayStyle.BREAKING_DISPATCH,
      isPinned: true,
      publishedAt: hoursAgo(2),
      selectedBlockIndex: 1,
      feedSectionLabel: "Key Vote & Schedule Impact",
      blocks: [
        {
          id: "b1",
          heading: "Council chambers packed for midnight-transit debate",
          text: "After three hours of public testimony from hospital shift workers, restaurant staff, and neighborhood associations, the City Council voted 9-0 Tuesday evening to fund extended weekend light rail operations.",
        },
        {
          id: "b2",
          heading: "What riders will see next month",
          text: "Beginning the first Friday of next month, trains along the Blue and Harbor lines will run every 20 minutes until 1:30 AM. The $1.8M pilot relies on existing municipal parking surplus funds rather than a fare hike, and transit officials will publish ridership audits every 90 days.",
        },
        {
          id: "b3",
          heading: "Station lighting and safety commitments",
          text: "Transit Police committed to staffing ambassadors at the four busiest transfer platforms after 10 PM, alongside upgraded LED platform lighting scheduled for completion before launch.",
        },
      ],
    },
    {
      slug: "eastside-elementary-solar-microgrid-grant",
      title: "Three Eastside Schools Selected for Resilient Solar Microgrid & Cooling Upgrade",
      subtitle: "State clean-energy grant covers battery backup so classrooms can serve as neighborhood cooling centers.",
      locality: "Eastside",
      sectionSlug: "schools",
      editorId: editorMarcus.id,
      feedDisplayStyle: FeedDisplayStyle.STANDARD,
      isPinned: false,
      publishedAt: hoursAgo(5),
      selectedBlockIndex: 0,
      feedSectionLabel: "Lead Summary",
      blocks: [
        {
          id: "s1",
          heading: "Zero local tax increase required",
          text: "Oakridge, Maplewood, and Harborview elementary schools will receive $4.2 million in state resilience funding to install rooftop solar arrays and high-capacity battery storage before next summer's heat season.",
        },
        {
          id: "s2",
          heading: "Dual benefit during summer outages",
          text: "District facilities director Priya Nair confirmed that each gymnasium will stay powered during regional grid outages, giving Eastside seniors and families air-conditioned shelter within walking distance.",
        },
      ],
    },
    {
      slug: "old-foundry-public-market-winter-vendors",
      title: "Old Foundry Public Market Announces 14 New Local Food & Craft Stalls for Winter",
      subtitle: "Long-vacant west wing opens Saturday with a neighborhood bakery, urban mushroom farm, and repair cafe.",
      locality: "West End",
      sectionSlug: "business",
      editorId: editorMarcus.id,
      feedDisplayStyle: FeedDisplayStyle.STANDARD,
      isPinned: false,
      publishedAt: hoursAgo(11),
      selectedBlockIndex: 1,
      feedSectionLabel: "Inside the West Wing",
      blocks: [
        {
          id: "m1",
          heading: "Reviving a century-old brick warehouse",
          text: "Following an eight-month restoration of its timber trusses and skylights, the Old Foundry Market is expanding indoors to keep independent vendors operating year-round.",
        },
        {
          id: "m2",
          heading: "Low-barrier incubator leases for first-time founders",
          text: "Half of the new stalls are reserved under a 6-month micro-lease program capped at 30% below commercial market rates, helping neighborhood bakers, spice blenders, and bicycle mechanics test brick-and-mortar demand.",
        },
      ],
    },
    {
      slug: "annual-budget-draft-parks-libraries-hearing",
      title: "Draft Municipal Budget Restores Sunday Library Hours Across All Six Branches",
      subtitle: "Public comment hearings open Thursday as council weighs library staffing against street paving timelines.",
      locality: "Citywide",
      sectionSlug: "city-hall",
      editorId: editorMaya.id,
      feedDisplayStyle: FeedDisplayStyle.STANDARD,
      isPinned: false,
      publishedAt: hoursAgo(19),
      selectedBlockIndex: 0,
      feedSectionLabel: "Budget Highlights",
      blocks: [
        {
          id: "c1",
          heading: "Sunday access returns after three-year hiatus",
          text: "The City Manager's preliminary 2027 budget allocates $640,000 to restore Sunday afternoon hours at all six public library branches, reversing pandemic-era reductions that drew sustained petitions from students and parents.",
        },
        {
          id: "c2",
          heading: "How residents can weigh in",
          text: "Written testimony is open online through Friday, and in-person hearings begin Thursday at 6:00 PM in Room 204 of City Hall.",
        },
      ],
    },
  ];

  for (const item of sampleArticles) {
    const sectionId = sections.get(item.sectionSlug)!;
    const selectedBlock = item.blocks[item.selectedBlockIndex] ?? item.blocks[0];
    const existing = await prisma.article.findUnique({ where: { slug: item.slug } });

    if (!existing) {
      const created = await prisma.article.create({
        data: {
          slug: item.slug,
          title: item.title,
          subtitle: item.subtitle,
          locality: item.locality,
          sectionId,
          editorId: item.editorId,
          feedDisplayStyle: item.feedDisplayStyle,
          isPinned: item.isPinned,
          status: ArticleStatus.PUBLISHED,
          publishedAt: item.publishedAt,
          feedExcerpt: selectedBlock.text,
          feedSectionLabel: item.feedSectionLabel,
          bodyBlocks: item.blocks as unknown as object,
          bodyHtml: blocksToHtml(item.blocks),
          likeCount: item.isPinned ? 42 : 18,
          dislikeCount: item.isPinned ? 2 : 1,
          commentCount: item.isPinned ? 2 : 1,
        },
      });

      await prisma.comment.create({
        data: {
          articleId: created.id,
          userId: readerAlex.id,
          body: "Great reporting — having clear timelines and exact budget numbers makes a huge difference for neighborhood readers.",
        },
      });
    }
  }

  // Subscribe readerAlex to Maya Lin and create a priority notification
  await prisma.editorSubscription.upsert({
    where: {
      subscriberId_editorId: {
        subscriberId: readerAlex.id,
        editorId: editorMaya.id,
      },
    },
    update: {},
    create: {
      subscriberId: readerAlex.id,
      editorId: editorMaya.id,
      priorityAlerts: true,
    },
  });

  const pinnedArticle = await prisma.article.findUnique({
    where: { slug: "downtown-light-rail-night-service-approved" },
  });

  if (pinnedArticle) {
    const existingNotif = await prisma.notification.findFirst({
      where: {
        recipientId: readerAlex.id,
        articleId: pinnedArticle.id,
      },
    });
    if (!existingNotif) {
      await prisma.notification.create({
        data: {
          recipientId: readerAlex.id,
          actorId: editorMaya.id,
          articleId: pinnedArticle.id,
          type: "PRIORITY_EDITOR_ARTICLE",
          title: "Priority Dispatch from Maya Lin",
          message: pinnedArticle.title,
          isPriority: true,
        },
      });
    }
  }

  console.log("Seed completed:", {
    admin: admin.email,
    editors: [editorMaya.email, editorMarcus.email],
    reader: readerAlex.email,
  });
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
