"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { Bell, LogOut, PenSquare, ShieldCheck, User } from "lucide-react";
import type { Role } from "@prisma/client";

export interface HeaderViewer {
  id: string;
  name: string;
  email: string;
  role: Role;
  unreadCount: number;
  priorityUnreadCount: number;
}

interface SiteHeaderProps {
  editionDate: string;
  viewer: HeaderViewer | null;
}

export function SiteHeader({ editionDate, viewer }: SiteHeaderProps) {
  const isEditorOrAdmin =
    viewer?.role === "EDITOR" || viewer?.role === "ADMIN";
  const isAdmin = viewer?.role === "ADMIN";

  return (
    <header className="border-b border-rule bg-paper">
      <div className="mx-auto max-w-6xl px-4">
        {/* Top utility strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule py-2 text-xs text-ink-muted">
          <div className="flex items-center gap-3 font-mono">
            <span>{editionDate}</span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden uppercase tracking-wider sm:inline">
              Local Community Edition
            </span>
          </div>

          <nav className="flex items-center gap-2 sm:gap-3">
            {isEditorOrAdmin && (
              <Link
                href="/studio"
                className="inline-flex items-center gap-1.5 border border-rule bg-paper-elevated px-2.5 py-1 font-medium text-ink transition hover:border-rule-strong"
              >
                <PenSquare className="h-3.5 w-3.5 text-accent" />
                <span>Editor Studio</span>
              </Link>
            )}
            {isAdmin && (
              <Link
                href="/admin/reports"
                className="inline-flex items-center gap-1.5 border border-rule bg-paper-elevated px-2.5 py-1 font-medium text-ink transition hover:border-rule-strong"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                <span>Admin</span>
              </Link>
            )}

            {viewer ? (
              <>
                <Link
                  href="/notifications"
                  className="relative inline-flex items-center gap-1.5 rounded border border-rule bg-paper-elevated px-2.5 py-1 font-medium text-ink transition hover:border-rule-strong"
                  title="Notifications"
                >
                  <Bell className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Alerts</span>
                  {viewer.unreadCount > 0 && (
                    <span
                      className={`inline-flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ${
                        viewer.priorityUnreadCount > 0
                          ? "bg-priority"
                          : "bg-accent"
                      }`}
                    >
                      {viewer.unreadCount}
                    </span>
                  )}
                </Link>

                <div className="flex items-center gap-2 border-l border-rule pl-2.5">
                  <span className="inline-flex items-center gap-1 font-medium text-ink">
                    <User className="h-3.5 w-3.5 text-ink-muted" />
                    <span className="max-w-28 truncate">{viewer.name}</span>
                  </span>
                  <span className="hidden rounded bg-paper-muted px-1.5 py-0.5 font-mono text-[10px] uppercase text-ink-muted sm:inline">
                    {viewer.role}
                  </span>
                  <button
                    type="button"
                    onClick={() => signOut({ callbackUrl: "/" })}
                    className="inline-flex items-center gap-1 text-ink-muted transition hover:text-accent"
                    title="Sign out"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-2 py-1 font-medium text-ink transition hover:text-accent"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="bg-ink px-3 py-1 font-semibold text-paper transition hover:opacity-90"
                >
                  Join Free
                </Link>
              </div>
            )}
          </nav>
        </div>

        {/* Masthead Nameplate */}
        <div className="py-5 text-center sm:py-6">
          <Link href="/" className="inline-block">
            <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-accent">
              Independent Local Journalism · Free To Read
            </p>
            <h1 className="broadsheet-headline mt-1 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
              The Civic Chronicle
            </h1>
          </Link>
        </div>

        <div className="double-rule" />
      </div>
    </header>
  );
}
