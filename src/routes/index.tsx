import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ManageAccountButton, SignInButton, SignOutButton, SignUpButton } from "@lovable.dev/lovable-auth-js";
import { useState } from "react";
import { lovable } from "@/integrations/lovable-client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): { error?: string; error_description?: string } => ({
    ...(typeof s["error"] === "string" ? { error: s["error"] } : {}),
    ...(typeof s["error_description"] === "string" ? { error_description: s["error_description"] } : {}),
  }),
  head: () => ({ meta: [
    { title: "Personal Fin Manager — Project preview" },
    { name: "description", content: "Personal Fin Manager source project, migrated to Lovable." },
    { property: "og:title", content: "Personal Fin Manager" },
    { property: "og:description", content: "A family savings and money management app." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Index,
});

function Index() {
  const router = useRouter();
  const { data: session, isPending } = lovable.auth.useSession();
  const search = Route.useSearch();
  const [authError, setAuthError] = useState<string | null>(null);
  return (
    <main className="mx-auto max-w-lg px-5 py-12">
      <p className="text-sm font-semibold uppercase tracking-widest text-primary">Source project preview</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">Personal Fin Manager</h1>
      <p className="mt-3 text-muted-foreground">Save a little every month. See your family's money grow.</p>
      <section className="mt-8 rounded-2xl border bg-card p-5 shadow-card">
        <h2 className="text-lg font-semibold">Your project is here</h2>
        <p className="mt-2 text-muted-foreground">The archive’s finance helpers and page files have been imported. Its main screens were holding pages, not a finished money-management app. No existing records were included.</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          {(["home", "money", "goals", "investments", "profile", "verify"] as const).map((page) => (
            <Button key={page} variant="outline" size="touch" asChild>
              <Link to={`/${page}`} preload={false}>{page.charAt(0).toUpperCase() + page.slice(1)}</Link>
            </Button>
          ))}
        </div>
      </section>
      <section className="mt-5 rounded-2xl border bg-card p-5 shadow-card">
        <h2 className="text-lg font-semibold">Account</h2>
        {isPending ? <p className="mt-3 text-muted-foreground">Checking sign-in…</p> : session ? (
          <>
            <p className="mt-2">Signed in as {session.user.name ?? session.user.email ?? "app user"}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <ManageAccountButton client={lovable.auth} locale="en" onError={(e) => setAuthError(e.message)}><Button variant="outline" size="touch">Manage account</Button></ManageAccountButton>
              <SignOutButton client={lovable.auth} callbackURL="/" onSignedOut={() => void router.invalidate()} onError={(e) => setAuthError(e.message)}><Button variant="outline" size="touch">Sign out</Button></SignOutButton>
            </div>
          </>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            <SignInButton client={lovable.auth} callbackURL="/" errorCallbackURL="/" locale="en" onSignedIn={() => void router.invalidate()} onError={(e) => setAuthError(e.message)}><Button size="touch">Sign in</Button></SignInButton>
            <SignUpButton client={lovable.auth} callbackURL="/" errorCallbackURL="/" locale="en" onSignedIn={() => void router.invalidate()} onError={(e) => setAuthError(e.message)}><Button variant="outline" size="touch">Create account</Button></SignUpButton>
          </div>
        )}
        {(authError || search.error) && <p role="alert" className="mt-3 text-destructive">Sign-in did not complete. {authError ?? search.error_description}</p>}
      </section>
    </main>
  );
}
