import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/rbac";
import { AuthForm } from "@/components/AuthForm";

async function RegisterContent({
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
      mode="register"
      callbackUrl={callbackUrl}
      hasGoogleOAuth={hasGoogleOAuth}
    />
  );
}

export default function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  return (
    <main className="px-4 py-12">
      <Suspense
        fallback={
          <div className="mx-auto max-w-md border border-rule bg-paper-elevated p-8 text-center text-sm text-ink-muted">
            Loading registration form...
          </div>
        }
      >
        <RegisterContent searchParamsPromise={searchParams} />
      </Suspense>
    </main>
  );
}
