import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/rbac";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { AdminUsersClient } from "@/components/AdminUsersClient";

async function AdminUsersContent() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login?callbackUrl=/admin/users");
  if (actor.role !== "ADMIN") redirect("/");

  if (!isDatabaseConfigured()) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <AdminNav />
        <div className="border border-priority/40 bg-priority-soft p-6 text-sm text-ink">
          Configure <code>DATABASE_URL</code> in <code>.env</code> to manage
          users and roles.
        </div>
      </div>
    );
  }

  const users = await prisma.user.findMany({
    orderBy: [{ role: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isSuspended: true,
      beat: true,
      _count: { select: { articles: true } },
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <AdminNav />
      <AdminUsersClient
        currentAdminId={actor.id}
        initialUsers={users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          isSuspended: u.isSuspended,
          beat: u.beat,
          articleCount: u._count.articles,
        }))}
      />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <main>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-ink-muted">
            Loading users...
          </div>
        }
      >
        <AdminUsersContent />
      </Suspense>
    </main>
  );
}
