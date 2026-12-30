"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  MapPin,
  Plus,
  Send,
  Save,
  Trash2,
} from "lucide-react";
import type { SectionSummary } from "@/lib/demo-data";
import type { ArticleBlock } from "@/lib/sanitize";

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
    blocks: ArticleBlock[];
    feedSectionLabel: string;
    feedExcerpt: string;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  };
}

export function ArticleComposer({
  sections,
  editorName,
  initialArticle,
}: ArticleComposerProps) {
  const router = useRouter();
  const isEditing = Boolean(initialArticle);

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

  const [blocks, setBlocks] = useState<ArticleBlock[]>(
    initialArticle?.blocks?.length
      ? initialArticle.blocks
      : [
          {
            id: "sec-1",
            heading: "Lead Summary",
            text: "",
          },
          {
            id: "sec-2",
            heading: "Local Impact & Context",
            text: "",
          },
        ]
  );

  const [selectedBlockId, setSelectedBlockId] = useState<string>(
    blocks[0]?.id ?? "sec-1"
  );
  const [customFeedExcerpt, setCustomFeedExcerpt] = useState(
    initialArticle?.feedExcerpt ?? ""
  );
  const [customFeedLabel, setCustomFeedLabel] = useState(
    initialArticle?.feedSectionLabel ?? ""
  );
  const [useCustomExcerpt, setUseCustomExcerpt] = useState(
    Boolean(initialArticle?.feedExcerpt)
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeSection = sections.find((s) => s.id === sectionId);
  const selectedBlock =
    blocks.find((b) => b.id === selectedBlockId) ?? blocks[0];

  const previewLabel = useCustomExcerpt
    ? customFeedLabel || selectedBlock?.heading || "Featured Section"
    : selectedBlock?.heading || "Featured Section";

  const previewExcerpt = useCustomExcerpt
    ? customFeedExcerpt || selectedBlock?.text || ""
    : selectedBlock?.text || "";

  function addBlock() {
    const newId = `sec-${Date.now().toString(36)}`;
    setBlocks((prev) => [
      ...prev,
      { id: newId, heading: "", text: "" },
    ]);
  }

  function updateBlock(id: string, patch: Partial<ArticleBlock>) {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, ...patch } : b))
    );
  }

  function removeBlock(id: string) {
    if (blocks.length <= 1) return;
    setBlocks((prev) => {
      const next = prev.filter((b) => b.id !== id);
      if (selectedBlockId === id && next[0]) {
        setSelectedBlockId(next[0].id);
      }
      return next;
    });
  }

  async function submitArticle(targetStatus: "DRAFT" | "PUBLISHED") {
    setError(null);
    setSaving(true);

    const validBlocks = blocks.filter((b) => b.text.trim().length > 0);
    if (validBlocks.length === 0) {
      setError("Please write at least one section of article text.");
      setSaving(false);
      return;
    }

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
          blocks: validBlocks,
          selectedFeedBlockId: selectedBlockId,
          feedSectionLabel: previewLabel || null,
          feedExcerpt: previewExcerpt || undefined,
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
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Editorial Composer & Feed Section Picker */}
      <div className="space-y-6 lg:col-span-7">
        <div className="border border-rule bg-paper-elevated p-5 sm:p-6">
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
                className="mt-1 w-full border border-rule bg-paper px-3 py-2 font-serif text-lg font-bold text-ink focus:border-rule-strong focus:outline-none"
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
                Cover Image URL (Optional)
              </label>
              <input
                type="url"
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                placeholder="https://images.example.com/local-photo.jpg"
                className="mt-1 w-full border border-rule bg-paper px-3 py-2 text-sm text-ink focus:border-rule-strong focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Structured Article Sections with Feed Preview Selection */}
        <div className="border border-rule bg-paper-elevated p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="broadsheet-headline text-xl font-bold text-ink">
                Article Sections & Feed Selection
              </h2>
              <p className="text-xs text-ink-muted">
                Click <strong>Show on Feed</strong> on any section to choose
                what readers see inside the front-page newspaper container.
              </p>
            </div>
            <button
              type="button"
              onClick={addBlock}
              className="inline-flex items-center gap-1 border border-rule-strong bg-paper px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-paper-muted"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Section</span>
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {blocks.map((block, index) => {
              const isSelectedForFeed =
                !useCustomExcerpt && selectedBlockId === block.id;
              return (
                <div
                  key={block.id}
                  className={`border p-4 transition ${
                    isSelectedForFeed
                      ? "border-accent bg-accent-soft/20"
                      : "border-rule bg-paper"
                  }`}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Section {index + 1}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setUseCustomExcerpt(false);
                          setSelectedBlockId(block.id);
                        }}
                        className={`inline-flex items-center gap-1 border px-2.5 py-1 text-[11px] font-semibold transition ${
                          isSelectedForFeed
                            ? "border-accent bg-accent text-white"
                            : "border-rule bg-paper-elevated text-ink-muted hover:border-rule-strong hover:text-ink"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {isSelectedForFeed
                            ? "Shown on News Feed"
                            : "Show on Feed"}
                        </span>
                      </button>

                      {blocks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeBlock(block.id)}
                          className="p-1 text-ink-muted hover:text-accent"
                          title="Remove section"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    value={block.heading ?? ""}
                    onChange={(e) =>
                      updateBlock(block.id, { heading: e.target.value })
                    }
                    placeholder="Section subheading (e.g., Key Vote & Impact)"
                    className="mb-2 w-full border border-rule bg-paper-elevated px-3 py-1.5 text-sm font-semibold text-ink focus:border-rule-strong focus:outline-none"
                  />

                  <textarea
                    rows={4}
                    value={block.text}
                    onChange={(e) =>
                      updateBlock(block.id, { text: e.target.value })
                    }
                    placeholder="Write this section of the story..."
                    className="w-full border border-rule bg-paper-elevated p-3 font-serif text-base leading-relaxed text-ink focus:border-rule-strong focus:outline-none"
                  />
                </div>
              );
            })}
          </div>

          {/* Optional Custom Feed Excerpt Override */}
          <div className="mt-5 border-t border-rule pt-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
              <input
                type="checkbox"
                checked={useCustomExcerpt}
                onChange={(e) => setUseCustomExcerpt(e.target.checked)}
                className="accent-accent"
              />
              <span>
                Customize or trim the feed container excerpt separately
              </span>
            </label>

            {useCustomExcerpt && (
              <div className="mt-3 space-y-2.5 border border-rule bg-paper p-3">
                <input
                  type="text"
                  value={customFeedLabel}
                  onChange={(e) => setCustomFeedLabel(e.target.value)}
                  placeholder="Feed section kicker (e.g., Key Takeaways)"
                  className="w-full border border-rule bg-paper-elevated px-3 py-1.5 text-xs font-semibold text-ink"
                />
                <textarea
                  rows={3}
                  value={customFeedExcerpt}
                  onChange={(e) => setCustomFeedExcerpt(e.target.value)}
                  placeholder="Write the exact snippet to display on the front-page feed..."
                  className="w-full border border-rule bg-paper-elevated p-2.5 font-serif text-sm text-ink"
                />
              </div>
            )}
          </div>
        </div>

        {error && (
          <p className="border border-accent bg-accent-soft px-4 py-2.5 text-xs font-semibold text-accent">
            {error}
          </p>
        )}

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

      {/* Right: Live Newspaper Container Preview */}
      <aside className="lg:col-span-5">
        <div className="sticky top-6 border border-rule bg-paper-muted p-4">
          <div className="mb-3 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
            <Eye className="h-4 w-4 text-accent" />
            <span>Live News Feed Container Preview</span>
          </div>

          <div
            className={`border bg-paper-elevated p-5 ${
              feedDisplayStyle === "BREAKING_DISPATCH"
                ? "border-accent"
                : "border-rule"
            }`}
          >
            {feedDisplayStyle === "BREAKING_DISPATCH" && (
              <div className="-mx-5 -mt-5 mb-4 bg-accent px-4 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
                Breaking Local Dispatch
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule pb-2.5 text-xs">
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

            <h3 className="broadsheet-headline mt-3 text-xl font-bold leading-snug text-ink">
              {title || "Your broadsheet headline appears here"}
            </h3>

            {subtitle && (
              <p className="mt-1 text-xs text-ink-muted">{subtitle}</p>
            )}

            <div className="mt-3 border-l-2 border-rule-strong bg-paper/70 py-2 pr-2 pl-3">
              {previewLabel && (
                <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
                  {previewLabel}
                </p>
              )}
              <p className="broadsheet-body text-sm leading-relaxed text-ink/90">
                {previewExcerpt ||
                  "Select any section on the left to preview the story excerpt shown on the front-page news feed."}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
