"use client";

import { useState } from "react";
import type { Role } from "@prisma/client";
import { ShieldAlert, ShieldCheck } from "lucide-react";

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  isSuspended: boolean;
  beat: string | null;
  articleCount: number;
}

export function AdminUsersClient({
  initialUsers,
  currentAdminId,
}: {
  initialUsers: AdminUserRow[];
  currentAdminId: string;
}) {
  const [users, setUsers] = useState(initialUsers);
  const [query, setQuery] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const filtered = users.filter((u) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  async function updateUser(
    id: string,
    patch: { role?: Role; isSuspended?: boolean; beat?: string | null }
  ) {
    setSavingId(id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error ?? "Update failed");
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, ...data.user } : u))
      );
      setMessage(`Updated ${data.user.name}.`);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search users by name, email, or role..."
          className="w-full max-w-sm border border-rule bg-paper-elevated px-3 py-2 text-sm text-ink focus:border-rule-strong focus:outline-none"
        />
        {message && <p className="text-xs font-semibold text-accent">{message}</p>}
      </div>

      <div className="overflow-x-auto border border-rule bg-paper-elevated">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-rule bg-paper font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Editor Beat</th>
              <th className="px-4 py-3">Articles</th>
              <th className="px-4 py-3">Account Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {filtered.map((user) => {
              const isSelf = user.id === currentAdminId;
              return (
                <tr key={user.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink">{user.name}</p>
                    <p className="text-xs text-ink-muted">{user.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={user.role}
                      disabled={isSelf || savingId === user.id}
                      onChange={(e) =>
                        updateUser(user.id, { role: e.target.value as Role })
                      }
                      className="border border-rule bg-paper px-2.5 py-1 text-xs font-semibold text-ink disabled:opacity-60"
                    >
                      <option value="READER">READER</option>
                      <option value="EDITOR">EDITOR</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      defaultValue={user.beat ?? ""}
                      placeholder="e.g., City Hall"
                      disabled={user.role === "READER" || savingId === user.id}
                      onBlur={(e) => {
                        const val = e.target.value.trim() || null;
                        if (val !== (user.beat ?? null)) {
                          updateUser(user.id, { beat: val });
                        }
                      }}
                      className="w-40 border border-rule bg-paper px-2 py-1 text-xs text-ink disabled:opacity-50"
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-muted">
                    {user.articleCount}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={isSelf || savingId === user.id}
                      onClick={() =>
                        updateUser(user.id, {
                          isSuspended: !user.isSuspended,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                        user.isSuspended
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-rule bg-paper text-ink hover:border-rule-strong"
                      }`}
                    >
                      {user.isSuspended ? (
                        <>
                          <ShieldAlert className="h-3.5 w-3.5" />
                          <span>Suspended (Reactivate)</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-3.5 w-3.5 text-ink-muted" />
                          <span>Active</span>
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
