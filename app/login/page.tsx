import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/rbac";
import { AuthForm } from "@/components/AuthForm";

async function LoginContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ callbackUrl?: string }>;
}) {
  const actor = await getCurrentActor();
  const sp = await searchParamsPromise;
  const callbackUrl = sp.callbackUrl ?? "/";

  if (actor) {
    redirect(callbackUrl.startsWith("/") ? callbackUrl : "/");
  }

  const hasGoogleOAuth = Boolean(
    process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
  );

  return (
    <AuthForm
      mode="login"
      callbackUrl={callbackUrl}
      hasGoogleOAuth={hasGoogleOAuth}
    />
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  return (
    <main className="px-4 py-12">
      <Suspense
        fallback={
          <div className="mx-auto max-w-md border border-rule bg-paper-elevated p-8 text-center text-sm text-ink-muted">
            Loading sign-in form...
          </div>
        }
      >
        <LoginContent searchParamsPromise={searchParams} />
      </Suspense>
    </main>
  );
}
