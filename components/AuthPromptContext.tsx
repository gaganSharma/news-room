"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import Link from "next/link";
import { Lock, X } from "lucide-react";

export type GatedActionReason =
  | "like"
  | "dislike"
  | "comment"
  | "report"
  | "subscribe"
  | "feed-following";

const REASON_COPY: Record<GatedActionReason, { title: string; body: string }> = {
  like: {
    title: "Sign in to recommend this story",
    body: "Reader accounts let you upvote local reporting and shape what rises to the front page.",
  },
  dislike: {
    title: "Sign in to rate this story",
    body: "Sign in with a free reader account to share feedback on local coverage.",
  },
  comment: {
    title: "Join the neighborhood conversation",
    body: "Sign in or create a free reader account to post comments and reply to neighbors.",
  },
  report: {
    title: "Sign in to submit a report",
    body: "Verified reader accounts help our moderation team review flags and stop spam.",
  },
  subscribe: {
    title: "Subscribe to this editor",
    body: "Create a free reader account to follow your favorite local editors and receive priority notifications when they publish.",
  },
  "feed-following": {
    title: "Sign in to view your Subscribed Editors",
    body: "Follow local journalists you trust to build a custom priority feed of their latest stories.",
  },
};

interface AuthPromptState {
  isOpen: boolean;
  reason: GatedActionReason;
  callbackUrl: string;
}

interface AuthPromptContextValue {
  openAuthPrompt: (reason: GatedActionReason, callbackUrl?: string) => void;
  closeAuthPrompt: () => void;
}

const AuthPromptContext = createContext<AuthPromptContextValue | null>(null);

export function AuthPromptProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<AuthPromptState>({
    isOpen: false,
    reason: "comment",
    callbackUrl: "/",
  });

  const openAuthPrompt = useCallback(
    (reason: GatedActionReason, callbackUrl?: string) => {
      const target =
        callbackUrl ??
        (typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : "/");
      setState({ isOpen: true, reason, callbackUrl: target });
    },
    []
  );

  const closeAuthPrompt = useCallback(() => {
    setState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const copy = REASON_COPY[state.reason];
  const encodedCallback = encodeURIComponent(state.callbackUrl);

  return (
    <AuthPromptContext.Provider value={{ openAuthPrompt, closeAuthPrompt }}>
      {children}
      {state.isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs"
          onClick={closeAuthPrompt}
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-prompt-title"
        >
          <div
            className="relative w-full max-w-md border-2 border-rule-strong bg-paper-elevated p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeAuthPrompt}
              className="absolute top-3 right-3 rounded p-1 text-ink-muted hover:bg-paper-muted hover:text-ink"
              aria-label="Close sign in prompt"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-accent">
              <Lock className="h-3.5 w-3.5" />
              <span>Reader Account Required</span>
            </div>

            <h2
              id="auth-prompt-title"
              className="broadsheet-headline mt-2 text-2xl font-bold text-ink"
            >
              {copy.title}
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {copy.body}
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Link
                href={`/login?callbackUrl=${encodedCallback}`}
                onClick={closeAuthPrompt}
                className="flex-1 bg-ink px-4 py-2.5 text-center text-sm font-semibold text-paper transition hover:opacity-90"
              >
                Sign In
              </Link>
              <Link
                href={`/register?callbackUrl=${encodedCallback}`}
                onClick={closeAuthPrompt}
                className="flex-1 border border-rule-strong bg-paper px-4 py-2.5 text-center text-sm font-semibold text-ink transition hover:bg-paper-muted"
              >
                Create Free Account
              </Link>
            </div>
          </div>
        </div>
      )}
    </AuthPromptContext.Provider>
  );
}

export function useAuthPrompt() {
  const ctx = useContext(AuthPromptContext);
  if (!ctx) {
    throw new Error("useAuthPrompt must be used inside AuthPromptProvider");
  }
  return ctx;
}
