"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bold,
  Code,
  Columns2,
  Eye,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  MapPin,
  Minus,
  PenLine,
  Quote,
  Save,
  Send,
  Sparkles,
  Strikethrough,
  TextSelect,
} from "lucide-react";
import type { SectionSummary } from "@/lib/demo-data";
import {
  extractFirstParagraphSummary,
  stripMarkdownToPlainText,
} from "@/lib/markdown";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";

interface ArticleComposerProps {
  sections: SectionSummary[];
  editorName: string;
  initialArticle?: {
    id: string;
    title: string;
    subtitle: string;
    sectionId: string;
    locality: string;
    coverImageUrl: string;
    feedDisplayStyle: "STANDARD" | "LEAD_PHOTO" | "BREAKING_DISPATCH";
    bodyMarkdown: string;
    feedSectionLabel: string;
    feedExcerpt: string;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  };
}

type EditorViewMode = "write" | "split" | "preview";

export function ArticleComposer({
  sections,
  editorName,
  initialArticle,
}: ArticleComposerProps) {
  const router = useRouter();
  const isEditing = Boolean(initialArticle);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [title, setTitle] = useState(initialArticle?.title ?? "");
  const [subtitle, setSubtitle] = useState(initialArticle?.subtitle ?? "");
  const [sectionId, setSectionId] = useState(
    initialArticle?.sectionId ?? sections[0]?.id ?? ""
  );
  const [locality, setLocality] = useState(
    initialArticle?.locality ?? "Citywide"
  );
  const [coverImageUrl, setCoverImageUrl] = useState(
    initialArticle?.coverImageUrl ?? ""
  );
  const [feedDisplayStyle, setFeedDisplayStyle] = useState<
    "STANDARD" | "LEAD_PHOTO" | "BREAKING_DISPATCH"
  >(initialArticle?.feedDisplayStyle ?? "STANDARD");

  const [bodyMarkdown, setBodyMarkdown] = useState(
    initialArticle?.bodyMarkdown ?? ""
  );
  const [viewMode, setViewMode] = useState<EditorViewMode>("split");

  // Separate dedicated feed summary fields
  const [feedSectionLabel, setFeedSectionLabel] = useState(
    initialArticle?.feedSectionLabel ?? ""
  );
  const [feedExcerpt, setFeedExcerpt] = useState(
    initialArticle?.feedExcerpt ?? ""
  );
  const [summaryNotice, setSummaryNotice] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeSection = sections.find((s) => s.id === sectionId);

  const plainWords = stripMarkdownToPlainText(bodyMarkdown)
    .split(/\s+/)
    .filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.ceil(plainWords / 220));

  function applyWrap(before: string, after: string, placeholder: string) {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = bodyMarkdown.slice(start, end) || placeholder;
    const next =
      bodyMarkdown.slice(0, start) +
      before +
      selected +
      after +
      bodyMarkdown.slice(end);
    setBodyMarkdown(next);

    const selStart = start + before.length;
    const selEnd = selStart + selected.length;
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(selStart, selEnd);
    });
  }

  function applyLinePrefix(prefix: string, placeholder: string) {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = bodyMarkdown.slice(start, end);

    const lineStart = bodyMarkdown.lastIndexOf("\n", start - 1) + 1;
    const needsLeadingNewline = lineStart !== start && selected.length === 0;

    if (selected.length > 0) {
      const formatted = selected
        .split("\n")
        .map((line) => `${prefix}${line}`)
        .join("\n");
      const next =
        bodyMarkdown.slice(0, start) + formatted + bodyMarkdown.slice(end);
      setBodyMarkdown(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start, start + formatted.length);
      });
      return;
    }

    const insertion = `${needsLeadingNewline ? "\n" : ""}${prefix}${placeholder}`;
    const next =
      bodyMarkdown.slice(0, start) + insertion + bodyMarkdown.slice(end);
    setBodyMarkdown(next);

    const selStart =
      start + (needsLeadingNewline ? 1 : 0) + prefix.length;
    const selEnd = selStart + placeholder.length;
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(selStart, selEnd);
    });
  }

  function insertDivider() {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const insertion = "\n\n---\n\n";
    const next =
      bodyMarkdown.slice(0, start) + insertion + bodyMarkdown.slice(start);
    setBodyMarkdown(next);
    const cursor = start + insertion.length;
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(cursor, cursor);
    });
  }

  function copySelectionToSummary() {
    const el = textareaRef.current;
    if (!el) return;
    const selected = bodyMarkdown.slice(el.selectionStart, el.selectionEnd).trim();
    if (!selected) {
      setSummaryNotice(
        "Highlight any text inside the Markdown editor first, then click this button."
      );
      setTimeout(() => setSummaryNotice(null), 3000);
      return;
    }
    const cleaned = stripMarkdownToPlainText(selected).slice(0, 1200);
    setFeedExcerpt(cleaned);
    setSummaryNotice("Copied highlighted selection into the News Feed Summary.");
    setTimeout(() => setSummaryNotice(null), 3000);
  }

  function autoFillSummaryFromLead() {
    const lead = extractFirstParagraphSummary(bodyMarkdown, 420);
    if (!lead) {
      setSummaryNotice("Write some article text first to auto-fill a summary.");
      setTimeout(() => setSummaryNotice(null), 3000);
      return;
    }
    setFeedExcerpt(lead);
    setSummaryNotice("Filled summary from the opening paragraph.");
    setTimeout(() => setSummaryNotice(null), 3000);
  }

  function handleEditorKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
      e.preventDefault();
      applyWrap("**", "**", "bold text");
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "i") {
      e.preventDefault();
      applyWrap("*", "*", "italic text");
    }
  }

  async function submitArticle(targetStatus: "DRAFT" | "PUBLISHED") {
    setError(null);

    if (title.trim().length < 5) {
      setError("Headline must be at least 5 characters.");
      return;
    }
    if (bodyMarkdown.trim().length < 20) {
      setError("Please write at least 20 characters in the article editor.");
      return;
    }
    if (feedExcerpt.trim().length < 10) {
      setError(
        "Please fill in the News Feed Summary Section (at least 10 characters) to show on the front page."
      );
      return;
    }

    setSaving(true);
    try {
      const url = isEditing
        ? `/api/studio/articles/${initialArticle!.id}`
        : "/api/studio/articles";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          subtitle: subtitle || null,
          sectionId,
          locality,
          coverImageUrl: coverImageUrl || null,
          feedDisplayStyle,
          bodyMarkdown,
          feedSectionLabel: feedSectionLabel || null,
          feedExcerpt,
          status: targetStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to save article");
        setSaving(false);
        return;
      }

      if (targetStatus === "PUBLISHED" && data.article?.slug) {
        router.push(`/articles/${data.article.slug}`);
      } else {
        router.push("/studio");
      }
      router.refresh();
    } catch {
      setError("Network error while saving article");
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Story Metadata */}
      <section className="border border-rule bg-paper-elevated p-5 sm:p-6">
        <h2 className="broadsheet-headline text-xl font-bold text-ink">
          Story Details
        </h2>

        <div className="mt-4 space-y-4">
          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
              Headline *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="City Council Approves..."
              className="mt-1 w-full border border-rule bg-paper px-3 py-2 font-serif text-xl font-bold text-ink focus:border-rule-strong focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
              Subtitle / Deck
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Short one-sentence summary under the headline"
              className="mt-1 w-full border border-rule bg-paper px-3 py-2 text-sm text-ink focus:border-rule-strong focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
                News Desk *
              </label>
              <select
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                className="mt-1 w-full border border-rule bg-paper px-3 py-2 text-sm text-ink focus:border-rule-strong focus:outline-none"
              >
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
                Neighborhood / Area *
              </label>
              <input
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="Downtown, Eastside..."
                className="mt-1 w-full border border-rule bg-paper px-3 py-2 text-sm text-ink focus:border-rule-strong focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
                Feed Style
              </label>
              <select
                value={feedDisplayStyle}
                onChange={(e) =>
                  setFeedDisplayStyle(
                    e.target.value as typeof feedDisplayStyle
                  )
                }
                className="mt-1 w-full border border-rule bg-paper px-3 py-2 text-sm text-ink focus:border-rule-strong focus:outline-none"
              >
                <option value="STANDARD">Standard Broadsheet</option>
                <option value="LEAD_PHOTO">Lead Photo</option>
                <option value="BREAKING_DISPATCH">Breaking Dispatch</option>
              </select>
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
                Cover Image URL (Optional)
              </label>
              <input
                type="url"
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                placeholder="https://images.example.com/photo.jpg"
                className="mt-1 w-full border border-rule bg-paper px-3 py-2 text-sm text-ink focus:border-rule-strong focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Big Single Markdown Editor with Built-in Formatting & Live Preview */}
      <section className="border border-rule bg-paper-elevated">
        {/* Header + View Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-5 py-3.5">
          <div>
            <h2 className="broadsheet-headline text-xl font-bold text-ink">
              Article Editor (Markdown)
            </h2>
            <p className="font-mono text-[11px] text-ink-muted">
              {plainWords} {plainWords === 1 ? "word" : "words"} · ~
              {readingMinutes} min read · Supports headings, bold, italics,
              quotes, lists, links &amp; tables
            </p>
          </div>

          <div
            className="inline-flex border border-rule bg-paper p-0.5 text-xs"
            role="tablist"
            aria-label="Editor view mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "write"}
              onClick={() => setViewMode("write")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold transition ${
                viewMode === "write"
                  ? "bg-ink text-paper"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>Write</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "split"}
              onClick={() => setViewMode("split")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold transition ${
                viewMode === "split"
                  ? "bg-ink text-paper"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              <span>Split Preview</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "preview"}
              onClick={() => setViewMode("preview")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold transition ${
                viewMode === "preview"
                  ? "bg-ink text-paper"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview</span>
            </button>
          </div>
        </div>

        {/* Built-in Markdown Formatting Toolbar */}
        {viewMode !== "preview" && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule bg-paper px-4 py-2">
            <div className="flex flex-wrap items-center gap-1">
              <ToolbarButton
                title="Heading 2 (##)"
                onClick={() => applyLinePrefix("## ", "Section Heading")}
              >
                <Heading2 className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                title="Heading 3 (###)"
                onClick={() => applyLinePrefix("### ", "Subheading")}
              >
                <Heading3 className="h-4 w-4" />
              </ToolbarButton>

              <span className="mx-1 h-4 w-px bg-rule" />

              <ToolbarButton
                title="Bold (Ctrl+B)"
                onClick={() => applyWrap("**", "**", "bold text")}
              >
                <Bold className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                title="Italic (Ctrl+I)"
                onClick={() => applyWrap("*", "*", "italic text")}
              >
                <Italic className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                title="Strikethrough"
                onClick={() => applyWrap("~~", "~~", "strikethrough")}
              >
                <Strikethrough className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                title="Inline Code"
                onClick={() => applyWrap("`", "`", "code")}
              >
                <Code className="h-4 w-4" />
              </ToolbarButton>

              <span className="mx-1 h-4 w-px bg-rule" />

              <ToolbarButton
                title="Pull Quote (>)"
                onClick={() => applyLinePrefix("> ", "Quote from local source")}
              >
                <Quote className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                title="Bullet List"
                onClick={() => applyLinePrefix("- ", "Key detail")}
              >
                <List className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                title="Numbered List"
                onClick={() => applyLinePrefix("1. ", "First item")}
              >
                <ListOrdered className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                title="Link"
                onClick={() => applyWrap("[", "](https://)", "link label")}
              >
                <Link2 className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton title="Horizontal Rule" onClick={insertDivider}>
                <Minus className="h-4 w-4" />
              </ToolbarButton>
            </div>

            <button
              type="button"
              onClick={copySelectionToSummary}
              className="inline-flex items-center gap-1.5 border border-rule bg-paper-elevated px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:border-accent hover:text-accent"
              title="Copy highlighted text into the News Feed Summary field below"
            >
              <TextSelect className="h-3.5 w-3.5" />
              <span>Use Selection as Feed Summary</span>
            </button>
          </div>
        )}

        {/* Editor & Live Markdown Preview Panes */}
        <div
          className={
            viewMode === "split"
              ? "grid grid-cols-1 divide-y divide-rule lg:grid-cols-2 lg:divide-x lg:divide-y-0"
              : ""
          }
        >
          {viewMode !== "preview" && (
            <div className="flex flex-col">
              <textarea
                ref={textareaRef}
                value={bodyMarkdown}
                onChange={(e) => setBodyMarkdown(e.target.value)}
                onKeyDown={handleEditorKeyDown}
                rows={22}
                placeholder={`Write your full local news report in Markdown...\n\n## Opening Headline\n\nStart with the core facts, who is affected, and when changes take effect.\n\n> "Add direct quotes from residents, council members, or officials."\n\n### Key Takeaways\n- First key detail\n- Second key detail`}
                className="min-h-[480px] w-full flex-1 resize-y bg-paper-elevated p-5 font-mono text-sm leading-relaxed text-ink placeholder:text-ink-muted/70 focus:outline-none"
              />
            </div>
          )}

          {viewMode !== "write" && (
            <div className="min-h-[480px] bg-paper/40 p-6 sm:p-8">
              <div className="mb-4 flex items-center justify-between border-b border-rule pb-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                  Formatted Article Preview
                </span>
                <span className="font-mono text-[11px] text-ink-muted">
                  By {editorName}
                </span>
              </div>

              {viewMode === "preview" && (
                <div className="mb-6 border-b border-rule pb-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="bg-paper-muted px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-accent">
                      {activeSection?.name ?? "Local News"}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted">
                      <MapPin className="h-3 w-3" />
                      {locality || "Citywide"}
                    </span>
                  </div>
                  <h1 className="broadsheet-headline mt-3 text-3xl font-bold text-ink">
                    {title || "Untitled Dispatch"}
                  </h1>
                  {subtitle && (
                    <p className="mt-2 text-base text-ink-muted">{subtitle}</p>
                  )}
                  {coverImageUrl && (
                    <div className="mt-4 overflow-hidden border border-rule">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={coverImageUrl}
                        alt={title || "Cover preview"}
                        className="max-h-80 w-full object-cover"
                      />
                    </div>
                  )}
                </div>
              )}

              {bodyMarkdown.trim() ? (
                <MarkdownRenderer content={bodyMarkdown} />
              ) : (
                <p className="broadsheet-body text-base italic text-ink-muted">
                  Start typing Markdown on the left to preview headings, quotes,
                  lists, links, and broadsheet formatting in real time.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 3. Dedicated Separate Field: Summary Section Shown on the News Feed */}
      <section className="border-2 border-rule-strong bg-paper-elevated p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-rule pb-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
              Front-Page Feed Container
            </p>
            <h2 className="broadsheet-headline mt-1 text-2xl font-bold text-ink">
              Article Summary Section for News Feed *
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Enter or paste the specific section/summary you want readers to
              see inside the newspaper card on the main news feed before they
              click to expand the full article.
            </p>
          </div>

          <button
            type="button"
            onClick={autoFillSummaryFromLead}
            className="inline-flex items-center gap-1.5 border border-rule-strong bg-paper px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-paper-muted"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            <span>Auto-fill from Opening Paragraph</span>
          </button>
        </div>

        {summaryNotice && (
          <p className="mt-3 border border-priority/40 bg-priority-soft px-3 py-2 text-xs text-ink">
            {summaryNotice}
          </p>
        )}

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Dedicated Summary Inputs */}
          <div className="space-y-4 lg:col-span-7">
            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
                Summary Section Label / Kicker (Optional)
              </label>
              <input
                type="text"
                maxLength={120}
                value={feedSectionLabel}
                onChange={(e) => setFeedSectionLabel(e.target.value)}
                placeholder="e.g., Lead Summary, Key Vote & Schedule Impact, What Changed"
                className="mt-1 w-full border border-rule bg-paper px-3 py-2 text-sm text-ink focus:border-rule-strong focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
                  Summary Text Shown on News Feed *
                </label>
                <span
                  className={`font-mono text-[11px] ${
                    feedExcerpt.length > 1100
                      ? "text-accent"
                      : "text-ink-muted"
                  }`}
                >
                  {feedExcerpt.length} / 1200
                </span>
              </div>
              <textarea
                rows={6}
                maxLength={1200}
                value={feedExcerpt}
                onChange={(e) => setFeedExcerpt(e.target.value)}
                placeholder="Paste or write the exact summary section that should appear inside this story's newspaper container on the home feed..."
                className="mt-1 w-full border border-rule bg-paper p-3.5 font-serif text-base leading-relaxed text-ink focus:border-rule-strong focus:outline-none"
              />
            </div>
          </div>

          {/* Right: Live News Feed Container Preview */}
          <div className="lg:col-span-5">
            <div className="border border-rule bg-paper-muted p-4">
              <div className="mb-2.5 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <Eye className="h-3.5 w-3.5 text-accent" />
                <span>Live Front-Page Feed Card Preview</span>
              </div>

              <div
                className={`border bg-paper-elevated p-4 ${
                  feedDisplayStyle === "BREAKING_DISPATCH"
                    ? "border-accent"
                    : "border-rule"
                }`}
              >
                {feedDisplayStyle === "BREAKING_DISPATCH" && (
                  <div className="-mx-4 -mt-4 mb-3 bg-accent px-4 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
                    Breaking Local Dispatch
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule pb-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="bg-paper-muted px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-accent">
                      {activeSection?.name ?? "Local News"}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted">
                      <MapPin className="h-3 w-3" />
                      {locality || "Citywide"}
                    </span>
                  </div>
                  <div className="text-ink-muted">
                    By <strong className="text-ink">{editorName}</strong> ·{" "}
                    <span className="font-mono text-[11px]">Just now</span>
                  </div>
                </div>

                <h3 className="broadsheet-headline mt-2.5 text-lg font-bold leading-snug text-ink">
                  {title || "Your broadsheet headline appears here"}
                </h3>

                {subtitle && (
                  <p className="mt-1 text-xs text-ink-muted">{subtitle}</p>
                )}

                <div className="mt-3 border-l-2 border-rule-strong bg-paper/70 py-2 pr-2 pl-3">
                  {feedSectionLabel.trim() && (
                    <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
                      {feedSectionLabel}
                    </p>
                  )}
                  <p className="broadsheet-body text-sm leading-relaxed text-ink/90">
                    {feedExcerpt.trim() ||
                      "Your front-page summary section will appear here inside the newspaper container."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <p className="border border-accent bg-accent-soft px-4 py-2.5 text-xs font-semibold text-accent">
          {error}
        </p>
      )}

      {/* 4. Save / Publish Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => submitArticle("DRAFT")}
          className="inline-flex items-center gap-2 border border-rule-strong bg-paper-elevated px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-paper-muted disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "Saving..." : "Save as Draft"}</span>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => submitArticle("PUBLISHED")}
          className="inline-flex items-center gap-2 bg-accent px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:opacity-90 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          <span>
            {saving ? "Publishing..." : "Publish & Notify Subscribers"}
          </span>
        </button>
      </div>
    </div>
  );
}

function ToolbarButton({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="rounded p-1.5 text-ink-muted transition hover:bg-paper-muted hover:text-ink"
    >
      {children}
    </button>
  );
}
