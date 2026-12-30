"use client";

import { useState } from "react";
import { BellPlus, BellRing } from "lucide-react";
import { useAuthPrompt } from "@/components/AuthPromptContext";

interface EditorSubscribeButtonProps {
  editorId: string;
  initialSubscribed: boolean;
  initialCount: number;
  isAuthenticated: boolean;
}

export function EditorSubscribeButton({
  editorId,
  initialSubscribed,
  initialCount,
  isAuthenticated,
}: EditorSubscribeButtonProps) {
  const { openAuthPrompt } = useAuthPrompt();
  const [subscribed, setSubscribed] = useState(initialSubscribed);
  const [count, setCount] = useState(initialCount);

  async function toggle() {
    if (!isAuthenticated) {
      openAuthPrompt("subscribe", `/editors/${editorId}`);
      return;
    }

    const prev = subscribed;
    setSubscribed(!prev);
    setCount((c) => Math.max(0, c + (prev ? -1 : 1)));

    try {
      const res = await fetch(`/api/editors/${editorId}/subscribe`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setSubscribed(Boolean(data.subscribed));
      if (typeof data.subscriberCount === "number") {
        setCount(data.subscriberCount);
      }
    } catch {
      setSubscribed(prev);
      setCount((c) => Math.max(0, c + (prev ? 1 : -1)));
    }
  }

  return (
    <div className="flex items-center gap-3">
      <span className="font-mono text-xs text-ink-muted">
        {count} {count === 1 ? "subscriber" : "subscribers"}
      </span>
      <button
        type="button"
        onClick={toggle}
        className={`inline-flex items-center gap-2 border px-4 py-2 text-xs font-semibold uppercase tracking-wider transition ${
          subscribed
            ? "border-priority bg-priority-soft text-priority"
            : "border-rule-strong bg-ink text-paper hover:opacity-90"
        }`}
      >
        {subscribed ? (
          <>
            <BellRing className="h-4 w-4" />
            <span>Subscribed (Priority Alerts)</span>
          </>
        ) : (
          <>
            <BellPlus className="h-4 w-4" />
            <span>Subscribe to Editor</span>
          </>
        )}
      </button>
    </div>
  );
}
