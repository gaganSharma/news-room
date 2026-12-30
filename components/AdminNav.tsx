"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flag, Layers, Users } from "lucide-react";

const TABS = [
  { href: "/admin/reports", label: "Reports & Moderation", icon: Flag },
  { href: "/admin/users", label: "Users & Roles", icon: Users },
  { href: "/admin/sections", label: "News Sections", icon: Layers },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <div className="mb-6 border-b border-rule pb-4">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
        Platform Administration
      </p>
      <h1 className="broadsheet-headline mt-1 text-3xl font-bold text-ink">
        Newsroom Governance & Moderation
      </h1>

      <nav className="mt-4 flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const active = pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
                active
                  ? "border-rule-strong bg-ink text-paper"
                  : "border-rule bg-paper-elevated text-ink-muted hover:border-rule-strong hover:text-ink"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
