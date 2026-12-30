"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Lock, Mail, User } from "lucide-react";

interface AuthFormProps {
  mode: "login" | "register";
  callbackUrl: string;
  hasGoogleOAuth: boolean;
}

export function AuthForm({
  mode,
  callbackUrl,
  hasGoogleOAuth,
}: AuthFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const safeCallback =
    callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
      ? callbackUrl
      : "/";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === "register") {
        const regRes = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        const regData = await regRes.json();
        if (!regRes.ok) {
          setError(regData.error ?? "Unable to create account");
          setLoading(false);
          return;
        }
      }

      const signInRes = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (!signInRes || signInRes.error) {
        setError("Invalid email or password (or account is suspended).");
        setLoading(false);
        return;
      }

      router.push(safeCallback);
      router.refresh();
    } catch {
      setError("Authentication failed. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md border-2 border-rule-strong bg-paper-elevated p-6 sm:p-8">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
        {mode === "login" ? "Reader & Newsroom Sign In" : "Free Reader Account"}
      </p>
      <h1 className="broadsheet-headline mt-2 text-3xl font-bold text-ink">
        {mode === "login"
          ? "Welcome back to The Civic Chronicle"
          : "Join your local newsroom"}
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        {mode === "login"
          ? "Sign in to vote, comment, report, and get priority alerts from your favorite editors."
          : "Reading is always free. Create an account to participate in discussions and subscribe to editors."}
      </p>

      {hasGoogleOAuth && (
        <div className="mt-5">
          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: safeCallback })}
            className="w-full border border-rule-strong bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-paper-muted"
          >
            Continue with Google
          </button>
          <div className="my-4 flex items-center gap-3 text-xs text-ink-muted">
            <div className="h-px flex-1 bg-rule" />
            <span className="font-mono uppercase">or with email</span>
            <div className="h-px flex-1 bg-rule" />
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {mode === "register" && (
          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
              Full Name
            </label>
            <div className="relative mt-1">
              <User className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-ink-muted" />
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full border border-rule bg-paper py-2 pr-3 pl-9 text-sm text-ink focus:border-rule-strong focus:outline-none"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
            Email Address
          </label>
          <div className="relative mt-1">
            <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-ink-muted" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full border border-rule bg-paper py-2 pr-3 pl-9 text-sm text-ink focus:border-rule-strong focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
            Password
          </label>
          <div className="relative mt-1">
            <Lock className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-ink-muted" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full border border-rule bg-paper py-2 pr-3 pl-9 text-sm text-ink focus:border-rule-strong focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p className="border border-accent/40 bg-accent-soft px-3 py-2 text-xs text-accent">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-ink px-4 py-2.5 text-sm font-semibold uppercase tracking-wider text-paper transition hover:opacity-90 disabled:opacity-50"
        >
          {loading
            ? "Please wait..."
            : mode === "login"
              ? "Sign In"
              : "Create Reader Account"}
        </button>
      </form>

      <div className="mt-6 border-t border-rule pt-4 text-center text-xs text-ink-muted">
        {mode === "login" ? (
          <span>
            New to The Civic Chronicle?{" "}
            <Link
              href={`/register?callbackUrl=${encodeURIComponent(safeCallback)}`}
              className="font-semibold text-accent hover:underline"
            >
              Create a free account
            </Link>
          </span>
        ) : (
          <span>
            Already have an account?{" "}
            <Link
              href={`/login?callbackUrl=${encodeURIComponent(safeCallback)}`}
              className="font-semibold text-accent hover:underline"
            >
              Sign in
            </Link>
          </span>
        )}
      </div>
    </div>
  );
}
