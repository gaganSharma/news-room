"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Maximize2, X } from "lucide-react";

interface ArticleModalShellProps {
  slug: string;
  children: React.ReactNode;
}

export function ArticleModalShell({ slug, children }: ArticleModalShellProps) {
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        router.back();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [router]);

  return (
    <div
      className="fixed inset-0 z-40 overflow-y-auto bg-ink/70 p-2 backdrop-blur-xs sm:p-6"
      onClick={() => router.back()}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="mx-auto my-2 max-w-4xl border-2 border-rule-strong bg-paper-elevated shadow-2xl sm:my-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Reddit-style sticky modal bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-rule bg-paper px-4 py-2.5 text-xs">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-1.5 font-semibold text-ink-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
            <span>Close & return to feed</span>
          </button>

          <a
            href={`/articles/${slug}`}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent hover:underline"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Open full page</span>
          </a>
        </div>

        {children}
      </div>
    </div>
  );
}
