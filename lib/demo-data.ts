import { extractMarkdownFromBodyBlocks } from "@/lib/markdown";
import { blocksToHtml, type ArticleBlock } from "@/lib/sanitize";

export interface SectionSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

export interface EditorSummary {
  id: string;
  name: string;
  image: string | null;
  bio: string | null;
  beat: string | null;
  subscriberCount?: number;
}

export interface FeedArticleItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  locality: string;
  feedExcerpt: string;
  feedSectionLabel: string | null;
  feedDisplayStyle: "STANDARD" | "LEAD_PHOTO" | "BREAKING_DISPATCH";
  coverImageUrl: string | null;
  isPinned: boolean;
  likeCount: number;
  dislikeCount: number;
  commentCount: number;
  publishedAt: string;
  section: SectionSummary;
  editor: EditorSummary;
  viewerVote: 1 | -1 | 0;
  isSubscribedToEditor: boolean;
}

export interface CommentItem {
  id: string;
  articleId: string;
  parentId: string | null;
  body: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    image: string | null;
    role: "READER" | "EDITOR" | "ADMIN";
  };
  replies: CommentItem[];
}

export interface FullArticleItem extends FeedArticleItem {
  bodyHtml: string;
  bodyMarkdown: string;
  bodyBlocks: ArticleBlock[];
  updatedAt: string;
  comments: CommentItem[];
}

export const DEMO_SECTIONS: SectionSummary[] = [
  { id: "sec-city-hall", name: "City Hall", slug: "city-hall", description: "Municipal policy, budgets, and council decisions." },
  { id: "sec-transit", name: "Transit & Streets", slug: "transit", description: "Buses, bike lanes, roadwork, and commuter updates." },
  { id: "sec-schools", name: "Schools & Youth", slug: "schools", description: "District board votes, campuses, and youth programs." },
  { id: "sec-business", name: "Local Business", slug: "business", description: "Main street openings, markets, and neighborhood jobs." },
  { id: "sec-safety", name: "Public Safety", slug: "safety", description: "Emergency alerts, neighborhood watch, and infrastructure." },
  { id: "sec-community", name: "Community & Arts", slug: "community", description: "Events, culture, parks, and local voices." },
];

const EDITOR_MAYA: EditorSummary = {
  id: "demo-editor-maya",
  name: "Maya Lin",
  image: null,
  bio: "Senior City Hall & Transit correspondent covering municipal budgets and urban planning.",
  beat: "City Hall & Transit",
  subscriberCount: 418,
};

const EDITOR_MARCUS: EditorSummary = {
  id: "demo-editor-marcus",
  name: "Marcus Thorne",
  image: null,
  bio: "Investigative reporter focused on public schools, neighborhood commerce, and local safety.",
  beat: "Schools & Neighborhoods",
  subscriberCount: 305,
};

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000).toISOString();

const RAW_DEMO_ARTICLES: Array<{
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  locality: string;
  section: SectionSummary;
  editor: EditorSummary;
  feedSectionLabel: string;
  feedDisplayStyle: "STANDARD" | "LEAD_PHOTO" | "BREAKING_DISPATCH";
  isPinned: boolean;
  likeCount: number;
  dislikeCount: number;
  commentCount: number;
  publishedAt: string;
  blocks: ArticleBlock[];
  selectedIndex: number;
}> = [
  {
    id: "demo-art-1",
    slug: "downtown-light-rail-night-service-approved",
    title: "City Council Unanimously Approves Late-Night Light Rail Expansion Through 2027",
    subtitle: "Service between Riverfront Station and Northgate will run until 1:30 AM on Fridays and Saturdays starting next month.",
    locality: "Downtown & Northgate",
    section: DEMO_SECTIONS[1],
    editor: EDITOR_MAYA,
    feedSectionLabel: "Key Vote & Schedule Impact",
    feedDisplayStyle: "BREAKING_DISPATCH",
    isPinned: true,
    likeCount: 42,
    dislikeCount: 2,
    commentCount: 2,
    publishedAt: hoursAgo(2),
    selectedIndex: 1,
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
    id: "demo-art-2",
    slug: "eastside-elementary-solar-microgrid-grant",
    title: "Three Eastside Schools Selected for Resilient Solar Microgrid & Cooling Upgrade",
    subtitle: "State clean-energy grant covers battery backup so classrooms can serve as neighborhood cooling centers.",
    locality: "Eastside",
    section: DEMO_SECTIONS[2],
    editor: EDITOR_MARCUS,
    feedSectionLabel: "Lead Summary",
    feedDisplayStyle: "STANDARD",
    isPinned: false,
    likeCount: 27,
    dislikeCount: 1,
    commentCount: 1,
    publishedAt: hoursAgo(5),
    selectedIndex: 0,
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
    id: "demo-art-3",
    slug: "old-foundry-public-market-winter-vendors",
    title: "Old Foundry Public Market Announces 14 New Local Food & Craft Stalls for Winter",
    subtitle: "Long-vacant west wing opens Saturday with a neighborhood bakery, urban mushroom farm, and repair cafe.",
    locality: "West End",
    section: DEMO_SECTIONS[3],
    editor: EDITOR_MARCUS,
    feedSectionLabel: "Inside the West Wing",
    feedDisplayStyle: "STANDARD",
    isPinned: false,
    likeCount: 31,
    dislikeCount: 0,
    commentCount: 1,
    publishedAt: hoursAgo(11),
    selectedIndex: 1,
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
    id: "demo-art-4",
    slug: "annual-budget-draft-parks-libraries-hearing",
    title: "Draft Municipal Budget Restores Sunday Library Hours Across All Six Branches",
    subtitle: "Public comment hearings open Thursday as council weighs library staffing against street paving timelines.",
    locality: "Citywide",
    section: DEMO_SECTIONS[0],
    editor: EDITOR_MAYA,
    feedSectionLabel: "Budget Highlights",
    feedDisplayStyle: "STANDARD",
    isPinned: false,
    likeCount: 19,
    dislikeCount: 2,
    commentCount: 1,
    publishedAt: hoursAgo(19),
    selectedIndex: 0,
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

export const DEMO_ARTICLES: FullArticleItem[] = RAW_DEMO_ARTICLES.map((item) => ({
  id: item.id,
  slug: item.slug,
  title: item.title,
  subtitle: item.subtitle,
  locality: item.locality,
  feedExcerpt: item.blocks[item.selectedIndex]?.text ?? item.blocks[0].text,
  feedSectionLabel: item.feedSectionLabel,
  feedDisplayStyle: item.feedDisplayStyle,
  coverImageUrl: null,
  isPinned: item.isPinned,
  likeCount: item.likeCount,
  dislikeCount: item.dislikeCount,
  commentCount: item.commentCount,
  publishedAt: item.publishedAt,
  updatedAt: item.publishedAt,
  section: item.section,
  editor: item.editor,
  viewerVote: 0,
  isSubscribedToEditor: false,
  bodyBlocks: item.blocks,
  bodyMarkdown: extractMarkdownFromBodyBlocks(item.blocks),
  bodyHtml: blocksToHtml(item.blocks),
  comments: [
    {
      id: `cmt-${item.id}-1`,
      articleId: item.id,
      parentId: null,
      body: "Appreciate the clear breakdown of numbers and effective dates — helpful for planning our neighborhood meeting.",
      createdAt: hoursAgo(1),
      user: {
        id: "demo-reader-alex",
        name: "Alex Rivera",
        image: null,
        role: "READER",
      },
      replies: item.isPinned
        ? [
            {
              id: `cmt-${item.id}-2`,
              articleId: item.id,
              parentId: `cmt-${item.id}-1`,
              body: "Agreed! Will be watching the 90-day ridership audit closely.",
              createdAt: hoursAgo(0.5),
              user: {
                id: "demo-reader-sam",
                name: "Samira Patel",
                image: null,
                role: "READER",
              },
              replies: [],
            },
          ]
        : [],
    },
  ],
}));

export const DEMO_EDITORS: EditorSummary[] = [EDITOR_MAYA, EDITOR_MARCUS];
