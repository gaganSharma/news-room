import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/rbac";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { AdminReportsClient } from "@/components/AdminReportsClient";

async function AdminReportsContent() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login?callbackUrl=/admin/reports");
  if (actor.role !== "ADMIN") redirect("/");

  if (!isDatabaseConfigured()) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <AdminNav />
        <div className="border border-priority/40 bg-priority-soft p-6 text-sm text-ink">
          Configure <code>DATABASE_URL</code> in <code>.env</code> to manage
          moderation reports.
        </div>
      </div>
    );
  }

  const reports = await prisma.report.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 80,
    select: {
      id: true,
      targetType: true,
      reason: true,
      details: true,
      status: true,
      createdAt: true,
      reporter: { select: { name: true } },
      article: { select: { id: true, slug: true, title: true, status: true } },
      comment: {
        select: {
          id: true,
          body: true,
          status: true,
          article: { select: { slug: true } },
        },
      },
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <AdminNav />
      <AdminReportsClient
        initialReports={reports.map((r) => ({
          id: r.id,
          targetType: r.targetType,
          reason: r.reason,
          details: r.details,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
          reporterName: r.reporter.name,
          article: r.article,
          comment: r.comment
            ? {
                id: r.comment.id,
                body: r.comment.body,
                status: r.comment.status,
                articleSlug: r.comment.article.slug,
              }
            : null,
        }))}
      />
    </div>
  );
}

export default function AdminReportsPage() {
  return (
    <main>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-ink-muted">
            Loading moderation queue...
          </div>
        }
      >
        <AdminReportsContent />
      </Suspense>
    </main>
  );
}
