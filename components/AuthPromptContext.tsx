"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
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
  const router = useRouter();
  const [state, setState] = useState<AuthPromptState>({
    isOpen: false,
    reason: "comment",
    callbackUrl: "/",
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const openAuthPrompt = useCallback(
    (reason: GatedActionReason, callbackUrl?: string) => {
      const target =
        callbackUrl ??
        (typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : "/");
      setError(null);
      setState({ isOpen: true, reason, callbackUrl: target });
    },
    []
  );

  const closeAuthPrompt = useCallback(() => {
    setState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  async function handleQuickLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (!res || res.error) {
        setError("Invalid email or password.");
        setLoading(false);
        return;
      }
      setLoading(false);
      closeAuthPrompt();
      router.refresh();
    } catch {
      setError("Sign in failed. Try again.");
      setLoading(false);
    }
  }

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

            <form onSubmit={handleQuickLogin} className="mt-4 space-y-2.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full border border-rule bg-paper px-3 py-2 text-sm text-ink focus:border-rule-strong focus:outline-none"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full border border-rule bg-paper px-3 py-2 text-sm text-ink focus:border-rule-strong focus:outline-none"
              />
              {error && <p className="text-xs text-accent">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-ink px-4 py-2 text-xs font-semibold uppercase tracking-wider text-paper transition hover:opacity-90 disabled:opacity-50"
              >
                {loading ? "Signing in..." : "Sign In & Continue"}
              </button>
            </form>

            <div className="mt-4 flex items-center justify-between border-t border-rule pt-3 text-xs">
              <Link
                href={`/register?callbackUrl=${encodedCallback}`}
                onClick={closeAuthPrompt}
                className="font-semibold text-accent hover:underline"
              >
                Create Free Account
              </Link>
              <Link
                href={`/login?callbackUrl=${encodedCallback}`}
                onClick={closeAuthPrompt}
                className="text-ink-muted hover:text-ink hover:underline"
              >
                More sign-in options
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
