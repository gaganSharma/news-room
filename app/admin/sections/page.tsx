import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/rbac";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { AdminSectionsClient } from "@/components/AdminSectionsClient";

async function AdminSectionsContent() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login?callbackUrl=/admin/sections");
  if (actor.role !== "ADMIN") redirect("/");

  if (!isDatabaseConfigured()) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <AdminNav />
        <div className="border border-priority/40 bg-priority-soft p-6 text-sm text-ink">
          Configure <code>DATABASE_URL</code> in <code>.env</code> to manage
          news sections.
        </div>
      </div>
    );
  }

  const sections = await prisma.section.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      _count: { select: { articles: true } },
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <AdminNav />
      <AdminSectionsClient
        initialSections={sections.map((s) => ({
          id: s.id,
          name: s.name,
          slug: s.slug,
          description: s.description,
          sortOrder: s.sortOrder,
          isActive: s.isActive,
          articleCount: s._count.articles,
        }))}
      />
    </div>
  );
}

export default function AdminSectionsPage() {
  return (
    <main>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-ink-muted">
            Loading sections...
          </div>
        }
      >
        <AdminSectionsContent />
      </Suspense>
    </main>
  );
}
