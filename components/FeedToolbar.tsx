"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { BellRing, Clock, Flame, Search, X } from "lucide-react";
import type { SectionSummary } from "@/lib/demo-data";
import type { FeedSort } from "@/lib/news-queries";
import { useAuthPrompt } from "@/components/AuthPromptContext";

interface FeedToolbarProps {
  sections: SectionSummary[];
  activeSection?: string;
  activeSort: FeedSort;
  activeQuery?: string;
  isAuthenticated: boolean;
}

export function FeedToolbar({
  sections,
  activeSection,
  activeSort,
  activeQuery = "",
  isAuthenticated,
}: FeedToolbarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openAuthPrompt } = useAuthPrompt();
  const [queryInput, setQueryInput] = useState(activeQuery);

  function updateParams(updates: Record<string, string | undefined>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, val] of Object.entries(updates)) {
      if (!val) {
        next.delete(key);
      } else {
        next.set(key, val);
      }
    }
    const qs = next.toString();
    router.push(qs ? `/?${qs}` : "/");
  }

  function handleSortClick(sort: FeedSort) {
    if (sort === "subscribed" && !isAuthenticated) {
      openAuthPrompt("feed-following", "/?sort=subscribed");
      return;
    }
    updateParams({ sort: sort === "latest" ? undefined : sort });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateParams({ q: queryInput.trim() || undefined });
  }

  return (
    <section className="border-b border-rule pb-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {/* Reddit-style feed sort tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleSortClick("latest")}
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
              activeSort === "latest"
                ? "border-rule-strong bg-ink text-paper"
                : "border-rule bg-paper-elevated text-ink-muted hover:border-rule-strong hover:text-ink"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Latest</span>
          </button>

          <button
            type="button"
            onClick={() => handleSortClick("top")}
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
              activeSort === "top"
                ? "border-rule-strong bg-ink text-paper"
                : "border-rule bg-paper-elevated text-ink-muted hover:border-rule-strong hover:text-ink"
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            <span>Top Stories</span>
          </button>

          <button
            type="button"
            onClick={() => handleSortClick("subscribed")}
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
              activeSort === "subscribed"
                ? "border-priority bg-priority text-white"
                : "border-rule bg-paper-elevated text-ink-muted hover:border-rule-strong hover:text-ink"
            }`}
          >
            <BellRing className="h-3.5 w-3.5" />
            <span>Subscribed Editors</span>
          </button>
        </div>

        {/* Search local stories */}
        <form
          onSubmit={handleSearchSubmit}
          className="relative flex w-full items-center md:w-72"
        >
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-ink-muted" />
          <input
            type="search"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Search local news or area..."
            className="w-full border border-rule bg-paper-elevated py-1.5 pr-8 pl-9 text-sm text-ink placeholder:text-ink-muted focus:border-rule-strong focus:outline-none"
          />
          {queryInput && (
            <button
              type="button"
              onClick={() => {
                setQueryInput("");
                updateParams({ q: undefined });
              }}
              className="absolute right-2 text-ink-muted hover:text-ink"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>
      </div>

      {/* Newspaper Section Filter Strip */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => updateParams({ section: undefined })}
          className={`px-2.5 py-1 font-mono text-xs uppercase tracking-wider transition ${
            !activeSection
              ? "border-b-2 border-accent font-bold text-ink"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          All Desks
        </button>
        {sections.map((section) => {
          const selected = activeSection === section.slug;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() =>
                updateParams({ section: selected ? undefined : section.slug })
              }
              className={`px-2.5 py-1 font-mono text-xs uppercase tracking-wider transition ${
                selected
                  ? "border-b-2 border-accent font-bold text-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {section.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}
