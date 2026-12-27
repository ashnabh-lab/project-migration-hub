import { Link, useRouter, useLocation } from "@tanstack/react-router";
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
  Plus,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import { lovable } from "@/integrations/lovable-client";
import { disablePush } from "@/lib/push";
import { Button } from "@/components/ui/button";
import { getSecurityState } from "@/lib/security.functions";
import { IdleWatcher } from "./IdleWatcher";
import { SamplePreview } from "./DemoPanels";
import { demoSection } from "@/lib/demo-data";
import { useLang } from "@/lib/i18n";
import { LangToggle } from "./ui";
import { EntrySheet } from "./EntrySheet";

const NAV = [
  ["/home", "Overview", Home],
  ["/money", "Trends", Wallet],
  ["/goals", "Goals & savings", Target],
  ["/bills", "Bills & calendar", Bell],
  ["/investments", "Portfolio", ChartNoAxesCombined],
  ["/profile", "Privacy & security", ShieldCheck],
  ["/practice", "Practice workspace", Sparkles],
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
  const location = useLocation();
  const { lang } = useLang();
  const [entryOpen, setEntryOpen] = useState(false);
  const navHindi: Record<string, string> = {
    "/home": "एक नज़र",
    "/money": "रुझान",
    "/goals": "लक्ष्य और बचत",
    "/bills": "बिल और कैलेंडर",
    "/investments": "पोर्टफोलियो",
    "/profile": "गोपनीयता और सुरक्षा",
    "/practice": "नमूना संसार",
  };
  const [error, setError] = useState("");
  const titleHindi: Record<string, string> = {
    "/home": "पैसे की पूरी तस्वीर",
    "/money": "अपने पैसों के रुझान समझें",
    "/goals": "बचत को एक मकसद दें",
    "/bills": "बिल की तारीखें याद रखें",
    "/investments": "अपनी संपत्ति की तस्वीर",
    "/profile": "गोपनीयता और सुरक्षा",
    "/privacy": "गोपनीयता नीति",
    "/verify": "अपने खाते की सुरक्षा करें",
  };
  const stateFn = useServerFn(getSecurityState);
  const state = useQuery({
    queryKey: ["security", session?.user.id],
    queryFn: () => stateFn(),
    enabled: !!session && location.pathname !== "/demo",
    retry: false,
  });
  return (
    <div className="workspace">
      <aside className="workspace-sidebar">
        <Link to="/home" className="workspace-brand">
          <span className="brand-dot">₹</span>
          <span>
            tribemoney
            <span className="block text-xs font-normal text-muted-foreground">
              {lang === "hi" ? "आज थोड़ा। कल और बेहतर।" : "A little today. More tomorrow."}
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
              {lang === "hi" ? navHindi[to] : label}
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
            TRIBEMONEY
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <LangToggle />
            {session ? (
              <>
                <span className="hidden text-xs text-muted-foreground sm:block">
                  {session.user.name ?? session.user.email ?? "App user"}
                </span>
                <ManageAccountButton
                  client={lovable.auth}
                  locale={lang}
                  onError={(e) => setError(e.message)}
                >
                  <Button variant="ghost" size="sm">
                    {lang === "hi" ? "खाता संभालें" : "Manage account"}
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
                    {lang === "hi" ? "साइन आउट" : "Sign out"}
                  </Button>
                </SignOutButton>
              </>
            ) : (
              !isPending && (
                <SignInButton
                  client={lovable.auth}
                  callbackURL="/home"
                  errorCallbackURL="/"
                  locale={lang}
                  onSignedIn={() => void router.invalidate()}
                  onError={(e) => setError(e.message)}
                >
                  <Button>{lang === "hi" ? "साइन इन" : "Sign in"}</Button>
                </SignInButton>
              )
            )}
          </div>
        </header>
        <main className="workspace-content">
          <div className="mb-7">
            <p className="eyebrow">MAKE ROOM FOR WHAT MATTERS</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              {lang === "hi" ? (titleHindi[location.pathname] ?? title) : title}
            </h1>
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
            <SamplePreview section={demoSection(location.pathname.slice(1))} />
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
        {location.pathname !== "/demo" &&
          (session && state.data?.status === "ok" ? (
            <>
              <Button
                className="expense-fab"
                aria-label={lang === "hi" ? "खर्च जोड़ें" : "Add expense"}
                onClick={() => setEntryOpen(true)}
              >
                <Plus size={25} />
                {lang === "hi" ? "खर्च जोड़ें" : "Add expense"}
              </Button>
              <EntrySheet open={entryOpen} onOpenChange={setEntryOpen} />
            </>
          ) : (
            <Button asChild className="expense-fab">
              <Link to="/demo" search={{ page: "home" }}>
                <Plus size={25} />
                {lang === "hi" ? "नमूना खर्च आज़माएँ" : "Try an expense"}
              </Link>
            </Button>
          ))}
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
