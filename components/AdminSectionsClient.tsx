"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

export interface AdminSectionRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  articleCount: number;
}

export function AdminSectionsClient({
  initialSections,
}: {
  initialSections: AdminSectionRow[];
}) {
  const [sections, setSections] = useState(initialSections);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function createSection(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/sections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: description || null,
          sortOrder: sections.length + 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to create section");
        return;
      }
      setSections((prev) => [
        ...prev,
        { ...data.section, articleCount: 0 },
      ]);
      setName("");
      setDescription("");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(sec: AdminSectionRow) {
    const res = await fetch("/api/admin/sections", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: sec.id, isActive: !sec.isActive }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setSections((prev) =>
      prev.map((s) =>
        s.id === sec.id ? { ...s, isActive: data.section.isActive } : s
      )
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <form
        onSubmit={createSection}
        className="space-y-4 border border-rule bg-paper-elevated p-5 lg:col-span-4"
      >
        <h2 className="broadsheet-headline text-xl font-bold text-ink">
          Add Local News Desk
        </h2>
        <div>
          <label className="block font-mono text-xs uppercase text-ink-muted">
            Section Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Parks & Climate"
            className="mt-1 w-full border border-rule bg-paper px-3 py-2 text-sm text-ink"
          />
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-ink-muted">
            Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short beat description"
            className="mt-1 w-full border border-rule bg-paper px-3 py-2 text-sm text-ink"
          />
        </div>
        {error && <p className="text-xs text-accent">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-1.5 bg-ink px-4 py-2 text-xs font-semibold uppercase tracking-wider text-paper disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>{saving ? "Creating..." : "Create Section"}</span>
        </button>
      </form>

      <div className="divide-y divide-rule border border-rule bg-paper-elevated lg:col-span-8">
        {sections.map((sec) => (
          <div
            key={sec.id}
            className="flex flex-wrap items-center justify-between gap-3 p-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-ink">{sec.name}</p>
                <span className="font-mono text-[11px] text-ink-muted">
                  /{sec.slug}
                </span>
                <span className="font-mono text-[11px] text-ink-muted">
                  · {sec.articleCount} articles
                </span>
              </div>
              {sec.description && (
                <p className="mt-0.5 text-xs text-ink-muted">
                  {sec.description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => toggleActive(sec)}
              className={`border px-3 py-1 text-xs font-semibold ${
                sec.isActive
                  ? "border-ink bg-ink text-paper"
                  : "border-rule bg-paper text-ink-muted"
              }`}
            >
              {sec.isActive ? "Active" : "Inactive"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
