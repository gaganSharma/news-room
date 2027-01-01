export interface LegacyArticleBlock {
  id: string;
  heading?: string;
  text: string;
}

export interface StoredMarkdownBody {
  format: "markdown";
  markdown: string;
}

export function extractMarkdownFromBodyBlocks(bodyBlocks: unknown): string {
  if (!bodyBlocks) return "";

  if (
    typeof bodyBlocks === "object" &&
    !Array.isArray(bodyBlocks) &&
    "format" in bodyBlocks &&
    (bodyBlocks as { format?: unknown }).format === "markdown" &&
    typeof (bodyBlocks as { markdown?: unknown }).markdown === "string"
  ) {
    return (bodyBlocks as StoredMarkdownBody).markdown;
  }

  if (Array.isArray(bodyBlocks)) {
    const legacy = bodyBlocks as LegacyArticleBlock[];
    return legacy
      .map((block) => {
        const heading = block.heading?.trim() ? `## ${block.heading.trim()}\n\n` : "";
        return `${heading}${block.text?.trim() ?? ""}`;
      })
      .filter(Boolean)
      .join("\n\n");
  }

  return "";
}

export function stripMarkdownToPlainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/(\*\*|__|\*|_|\~\~)/g, "")
    .replace(/^[-*_]{3,}\s*$/gm, "")
    .replace(/\n{2,}/g, "\n\n")
    .trim();
}

export function extractFirstParagraphSummary(
  markdown: string,
  maxLength = 420
): string {
  const plain = stripMarkdownToPlainText(markdown);
  const paragraphs = plain
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n/g, " ").trim())
    .filter((p) => p.length > 0);

  const candidate = paragraphs.find((p) => p.length >= 40) ?? paragraphs[0] ?? "";
  if (candidate.length <= maxLength) return candidate;
  return `${candidate.slice(0, maxLength - 1).trimEnd()}…`;
}
