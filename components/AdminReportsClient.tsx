"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, EyeOff } from "lucide-react";
import { formatRelativeTime } from "@/lib/time";

export interface AdminReportRow {
  id: string;
  targetType: "ARTICLE" | "COMMENT";
  reason: string;
  details: string | null;
  status: "OPEN" | "DISMISSED" | "CONTENT_HIDDEN";
  createdAt: string;
  reporterName: string;
  article: { id: string; slug: string; title: string; status: string } | null;
  comment: { id: string; body: string; status: string; articleSlug: string } | null;
}

export function AdminReportsClient({
  initialReports,
}: {
  initialReports: AdminReportRow[];
}) {
  const [reports, setReports] = useState(initialReports);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function resolveReport(
    id: string,
    action: "DISMISS" | "HIDE_CONTENT"
  ) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/reports/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setReports((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status: data.report.status } : r
        )
      );
    } finally {
      setBusyId(null);
    }
  }

  const openReports = reports.filter((r) => r.status === "OPEN");
  const resolvedReports = reports.filter((r) => r.status !== "OPEN");

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-accent">
          Open Moderation Queue ({openReports.length})
        </h2>

        {openReports.length === 0 ? (
          <div className="border border-dashed border-rule bg-paper-elevated p-6 text-sm text-ink-muted">
            No open reports. The community feed is clear.
          </div>
        ) : (
          <div className="space-y-3">
            {openReports.map((report) => (
              <div
                key={report.id}
                className="border border-accent/40 bg-paper-elevated p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="bg-accent px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                      {report.targetType}
                    </span>
                    <span className="bg-paper-muted px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-ink">
                      {report.reason}
                    </span>
                    <span className="text-ink-muted">
                      Reported by <strong>{report.reporterName}</strong> ·{" "}
                      {formatRelativeTime(report.createdAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === report.id}
                      onClick={() => resolveReport(report.id, "DISMISS")}
                      className="inline-flex items-center gap-1 border border-rule bg-paper px-3 py-1.5 text-xs font-semibold text-ink hover:border-rule-strong disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Dismiss</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === report.id}
                      onClick={() => resolveReport(report.id, "HIDE_CONTENT")}
                      className="inline-flex items-center gap-1 bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Hide Content</span>
                    </button>
                  </div>
                </div>

                {report.article && (
                  <div className="mt-3 border-l-2 border-rule-strong pl-3">
                    <Link
                      href={`/articles/${report.article.slug}`}
                      className="broadsheet-headline text-base font-bold text-ink hover:text-accent hover:underline"
                    >
                      {report.article.title}
                    </Link>
                  </div>
                )}

                {report.comment && (
                  <div className="mt-3 border-l-2 border-rule-strong pl-3 text-sm text-ink">
                    <p>&ldquo;{report.comment.body}&rdquo;</p>
                    <Link
                      href={`/articles/${report.comment.articleSlug}`}
                      className="mt-1 inline-block text-xs text-accent hover:underline"
                    >
                      View context →
                    </Link>
                  </div>
                )}

                {report.details && (
                  <p className="mt-2 text-xs text-ink-muted">
                    Reporter note: {report.details}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {resolvedReports.length > 0 && (
        <section>
          <h2 className="mb-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Recently Resolved ({resolvedReports.length})
          </h2>
          <div className="divide-y divide-rule border border-rule bg-paper-elevated">
            {resolvedReports.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-mono uppercase text-ink-muted">
                    [{r.targetType}] {r.reason}
                  </span>{" "}
                  — {r.article?.title ?? r.comment?.body.slice(0, 80)}
                </div>
                <span className="bg-paper-muted px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-ink">
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
