import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import {
  ManageAccountButton,
  SignInButton,
  SignOutButton,
  SignUpButton,
} from "@lovable.dev/lovable-auth-js";
import { useState } from "react";
import { lovable } from "@/integrations/lovable-client";
import { disablePush } from "@/lib/push";
import { Button } from "@/components/ui/button";
import { DemoPanels } from "@/components/app/DemoPanels";
import { LangToggle } from "@/components/app/ui";
import { useLang } from "@/lib/i18n";
import { Plus, ShieldCheck, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): { error?: string; error_description?: string } => ({
    ...(typeof s["error"] === "string" ? { error: s["error"] } : {}),
    ...(typeof s["error_description"] === "string"
      ? { error_description: s["error_description"] }
      : {}),
  }),
  head: () => ({
    meta: [
      { title: "tribemoney — Your money, simplified" },
      {
        name: "description",
        content:
          "Plan your savings, understand your spending and keep your financial data private.",
      },
      { property: "og:title", content: "tribemoney" },
      { property: "og:description", content: "A family savings and money management app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const router = useRouter();
  const { data: session, isPending } = lovable.auth.useSession();
  const search = Route.useSearch();
  const [authError, setAuthError] = useState<string | null>(null);
  const { lang } = useLang();
  const text = (en: string, hi: string) => (lang === "hi" ? hi : en);
  return (
    <main className="welcome-page">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="text-2xl font-bold tracking-tight text-primary">
          tribemoney<span className="text-chart-2">.</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <LangToggle />
          {!isPending && !session && (
            <SignInButton
              client={lovable.auth}
              callbackURL="/home"
              errorCallbackURL="/"
              locale={lang}
              onSignedIn={() => void router.invalidate()}
              onError={(e) => setAuthError(e.message)}
            >
              <Button variant="ghost">{text("Sign in", "साइन इन")}</Button>
            </SignInButton>
          )}
          {session && (
            <Button asChild variant="outline">
              <Link to="/home">{text("My overview", "मेरा खाता")}</Link>
            </Button>
          )}
        </div>
      </header>
      <section className="welcome-grid">
        <div className="min-w-0">
          <p className="finance-badge">
            {text("SMALL STEPS. FAMILY-SIZED DREAMS.", "छोटे कदम। परिवार के बड़े सपने।")}
          </p>
          <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            {text("Make room for your family's tomorrow.", "अपने परिवार के कल के लिए, आज से बचत।")}
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
            {text(
              "Know where your money goes. Stay ahead of bills. Save for school fees, festivals and the things that matter — with your personal spending kept private.",
              "जानें पैसा कहाँ जाता है। बिल समय पर याद रखें। स्कूल फीस, त्योहार और ज़रूरी सपनों के लिए बचाएँ — अपने निजी खर्च को निजी रखते हुए।",
            )}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            {!session ? (
              <SignUpButton
                client={lovable.auth}
                callbackURL="/home"
                errorCallbackURL="/"
                locale={lang}
                onSignedIn={() => void router.invalidate()}
                onError={(e) => setAuthError(e.message)}
              >
                <Button size="touch">
                  {text("Create account", "खाता बनाएँ")}
                  <ArrowRight size={18} />
                </Button>
              </SignUpButton>
            ) : (
              <Button asChild size="touch">
                <Link to="/home">{text("Open my overview", "मेरा खाता खोलें")}</Link>
              </Button>
            )}
            <Button asChild variant="outline" size="touch">
              <Link to="/demo" search={{ page: "home" }} preload={false}>
                {text("Try the demo", "डेमो आज़माएँ")}
              </Link>
            </Button>
          </div>
          <p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck size={18} className="shrink-0 text-primary" />
            {text(
              "No bank password. No automatic bank access. Your consent comes first.",
              "बैंक का पासवर्ड नहीं। बैंक तक अपने-आप पहुँच नहीं। पहले आपकी अनुमति।",
            )}
          </p>
          {(authError || search.error) && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {text("Sign-in did not complete.", "साइन-इन पूरा नहीं हुआ।")}{" "}
              {authError ?? search.error_description}
            </p>
          )}
        </div>
        <div
          className="welcome-picture"
          aria-label={text("Filled sample dashboard", "भरा हुआ नमूना डैशबोर्ड")}
        >
          <DemoPanels compact />
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          [
            "🥕",
            text("An expense, without the fuss", "आसानी से खर्च दर्ज करें"),
            text(
              "Amount, a category, save. Start with what you know.",
              "राशि, श्रेणी और सेव। जो पता है, उससे शुरू करें।",
            ),
          ],
          [
            "🎒",
            text("Plans that feel like real life", "ज़िंदगी से जुड़े प्लान"),
            text(
              "School fees, festivals, a wedding — give every saving a purpose.",
              "स्कूल फीस, त्योहार, शादी — हर बचत का मकसद हो।",
            ),
          ],
          [
            "🛡️",
            text("Private is the starting point", "शुरुआत गोपनीयता से"),
            text(
              "Choose each data type separately. Export or erase your records.",
              "हर तरह के डेटा की अलग अनुमति। रिकॉर्ड डाउनलोड या मिटाएँ।",
            ),
          ],
        ].map(([icon, title, body]) => (
          <article className="sample-stat" key={title}>
            <span className="text-3xl">{icon}</span>
            <h2 className="mt-4 font-bold">{title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{body}</p>
          </article>
        ))}
      </section>
      {session && (
        <section className="mt-8 flex flex-wrap items-center gap-3 text-sm">
          <span>{session.user.name ?? session.user.email ?? text("Signed in", "साइन इन हैं")}</span>
          <ManageAccountButton
            client={lovable.auth}
            locale={lang}
            onError={(e) => setAuthError(e.message)}
          >
            <Button variant="outline">{text("Manage account", "खाता संभालें")}</Button>
          </ManageAccountButton>
          <SignOutButton
            client={lovable.auth}
            callbackURL="/"
            onSignedOut={() => {
              void disablePush();
              void router.invalidate();
            }}
            onError={(e) => setAuthError(e.message)}
          >
            <Button variant="ghost">{text("Sign out", "साइन आउट")}</Button>
          </SignOutButton>
        </section>
      )}
      <footer className="mt-10 flex flex-wrap justify-between gap-4 border-t py-6 text-xs text-muted-foreground">
        <span>{text("A little today. More tomorrow.", "आज थोड़ा। कल और बेहतर।")}</span>
        <Link to="/privacy">{text("Privacy policy", "गोपनीयता नीति")}</Link>
      </footer>
      <Button asChild className="expense-fab">
        <Link to="/demo" search={{ page: "home" }}>
          <Plus size={25} />
          {text("Try an expense", "नमूना खर्च आज़माएँ")}
        </Link>
      </Button>
    </main>
  );
}
