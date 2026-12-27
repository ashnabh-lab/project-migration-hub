import { Link, useRouter } from "@tanstack/react-router";
import { ManageAccountButton, SignInButton, SignOutButton } from "@lovable.dev/lovable-auth-js";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type ReactNode } from "react";
import {
  Home,
  Wallet,
  Target,
  ChartNoAxesCombined,
  Bell,
  ShieldCheck,
  Globe,
  ArrowUpRight,
} from "lucide-react";
import { lovable } from "@/integrations/lovable-client";
import { disablePush } from "@/lib/push";
import { Button } from "@/components/ui/button";
import { getSecurityState } from "@/lib/security.functions";
import { IdleWatcher } from "./IdleWatcher";

const NAV = [
  ["/home", "Overview", Home],
  ["/money", "Trends", Wallet],
  ["/goals", "Goals & savings", Target],
  ["/bills", "Bills & calendar", Bell],
  ["/investments", "Portfolio", ChartNoAxesCombined],
  ["/market", "Market Insights", Globe],
  ["/profile", "Privacy & security", ShieldCheck],
] as const;
export function Workspace({
  title,
  subtitle,
  children,
  publicPage = false,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  publicPage?: boolean;
}) {
  const { data: session, isPending } = lovable.auth.useSession();
  const router = useRouter();
  const [error, setError] = useState("");
  const stateFn = useServerFn(getSecurityState);
  const state = useQuery({
    queryKey: ["security", session?.user.id],
    queryFn: () => stateFn(),
    enabled: !!session && !publicPage,
    retry: false,
  });
  return (
    <div className="workspace">
      <aside className="workspace-sidebar">
        <Link to="/home" className="workspace-brand">
          <span className="brand-dot">₹</span>
          <span>
            Personal Fin
            <span className="block text-xs font-normal text-muted-foreground">
              A little today. More tomorrow.
            </span>
          </span>
        </Link>
        <p className="nav-label">YOUR MONEY, SIMPLIFIED</p>
        <nav aria-label="Main navigation">
          {NAV.map(([to, label, Icon]) => (
            <Link
              key={to}
              to={to}
              preload={false}
              className="workspace-nav"
              activeProps={{ className: "workspace-nav selected" }}
            >
              <Icon size={19} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-note">
          <ShieldCheck size={22} />
          <p className="mt-2 font-semibold">Private by design</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Your money. Your choices. Separate consent for every data type.
          </p>
          <Link
            to="/privacy"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary"
          >
            Privacy policy <ArrowUpRight size={13} />
          </Link>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="workspace-topbar">
          <span className="text-xs font-semibold tracking-widest text-muted-foreground">
            PERSONAL FIN MANAGER
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {session ? (
              <>
                <span className="hidden text-xs text-muted-foreground sm:block">
                  {session.user.name ?? session.user.email ?? "App user"}
                </span>
                <ManageAccountButton
                  client={lovable.auth}
                  locale="en"
                  onError={(e) => setError(e.message)}
                >
                  <Button variant="ghost" size="sm">
                    Manage account
                  </Button>
                </ManageAccountButton>
                <SignOutButton
                  client={lovable.auth}
                  callbackURL="/"
                  onSignedOut={() => {
                    void disablePush();
                    void router.invalidate();
                  }}
                  onError={(e) => setError(e.message)}
                >
                  <Button variant="outline" size="sm">
                    Sign out
                  </Button>
                </SignOutButton>
              </>
            ) : (
              !isPending && (
                <SignInButton
                  client={lovable.auth}
                  callbackURL="/home"
                  errorCallbackURL="/"
                  locale="en"
                  onSignedIn={() => void router.invalidate()}
                  onError={(e) => setError(e.message)}
                >
                  <Button>Sign in</Button>
                </SignInButton>
              )
            )}
          </div>
        </header>
        <main className="workspace-content">
          <div className="mb-7">
            <p className="eyebrow">MAKE ROOM FOR WHAT MATTERS</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
          </div>
          {error && <p role="alert">{error}</p>}
          {publicPage ? (
            children
          ) : isPending || (state.isPending && !!session) ? (
            <Notice
              title="Checking your secure session"
              text="Your financial records stay locked while we check this device."
            />
          ) : !session ? (
            <Notice
              title="Your money stays private"
              text="Sign in to see your own financial records and consent choices."
            />
          ) : state.isError ? (
            <Notice
              title="We couldn’t verify this device"
              text="Try again or confirm your authenticator code."
              action={
                <Button asChild>
                  <Link to="/verify">Confirm code</Link>
                </Button>
              }
            />
          ) : state.data?.status === "ok" ? (
            <>
              <IdleWatcher />
              {children}
            </>
          ) : (
            <Notice
              title="One more step to protect your money"
              text="Set up or confirm your authenticator before opening financial records."
              action={
                <Button asChild>
                  <Link to="/verify">Protect my account</Link>
                </Button>
              }
            />
          )}
        </main>
        <footer className="workspace-footer">
          Made for thoughtful money decisions. <Link to="/privacy">Privacy policy</Link>
        </footer>
      </div>
    </div>
  );
}
export function Notice({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <section className="finance-panel">
      <div className="notice-icon">
        <ShieldCheck size={24} />
      </div>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      <p className="mt-2 max-w-xl text-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </section>
  );
}
export function Panel({
  title,
  description,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`finance-panel ${className}`}>
      {title && <h2 className="text-lg font-bold tracking-tight">{title}</h2>}
      {description && (
        <p className="mt-1 mb-5 text-xs leading-relaxed text-muted-foreground">{description}</p>
      )}
      {children}
    </section>
  );
}
export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="finance-panel stat-card">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
      {note && <p className="mt-2 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}
export function DataStatus({
  query,
}: {
  query: { isPending: boolean; isError: boolean; error: unknown };
}) {
  return query.isPending ? (
    <p className="finance-panel">Loading your records…</p>
  ) : query.isError ? (
    <p role="alert" className="finance-panel text-destructive">
      Unable to load your records. Check your consent and try again.
    </p>
  ) : null;
}
export function ConsentNeeded({ type }: { type: string }) {
  return (
    <Notice
      title={`Choose consent for ${type}`}
      text="This data is off until you choose to share it. You can withdraw consent at any time."
      action={
        <Button asChild>
          <Link to="/profile">Review my choices</Link>
        </Button>
      }
    />
  );
}
