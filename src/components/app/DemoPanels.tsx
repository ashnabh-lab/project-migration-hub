import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, ArrowUpRight, ShieldCheck, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { formatINR } from "@/lib/format";
import {
  SAMPLE_MONTHS,
  SAMPLE_EXPENSES,
  SAMPLE_GOALS,
  SAMPLE_BILLS,
  LOCAL_PLANS,
  type DemoSection,
} from "@/lib/demo-data";

export function DemoPanels({
  section = "home",
  compact = false,
  interactive = false,
}: {
  section?: DemoSection;
  compact?: boolean;
  interactive?: boolean;
}) {
  const { lang } = useLang();
  const text = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const [extra, setExtra] = useState(0);
  const [amount, setAmount] = useState("");
  const [entryOpen, setEntryOpen] = useState(false);
  const [paid, setPaid] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState("food");
  const money = (n: number) => formatINR(n);
  return (
    <div className="demo-panels grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="finance-badge">
          {text("FICTIONAL FAMILY · SAMPLE DATA", "काल्पनिक परिवार · नमूना डेटा")}
        </span>
        {!compact && (
          <span className="text-xs text-muted-foreground">
            {text("Illustration dated 27 December 2026", "उदाहरण: 27 दिसंबर 2026")}
          </span>
        )}
      </div>
      {(section === "home" || section === "money") && (
        <>
          <section className="spending-spotlight">
            <p className="text-sm font-medium">
              {text("Room in this month's plan", "इस महीने के प्लान में बची राशि")}
            </p>
            <p className="mt-2 text-4xl font-bold tracking-tight">{money(10500 - extra)}</p>
            <p className="mt-3 text-xs leading-relaxed">
              {text(
                "Sample estimate after recorded spending, unpaid December bills and planned goal savings. Not a guarantee of what is safe to spend.",
                "दर्ज खर्च, दिसंबर के बकाया बिल और लक्ष्य की बचत के बाद नमूना अनुमान। यह सुरक्षित खर्च की गारंटी नहीं है।",
              )}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="spotlight-chip">{text("December 2026", "दिसंबर 2026")}</span>
              <span className="spotlight-chip">
                {text("No bank connection needed", "बैंक जोड़ना ज़रूरी नहीं")}
              </span>
            </div>
          </section>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              [text("Income", "कमाई"), 60000, "💚"],
              [text("Spent", "खर्च"), 32450 + extra, "🧡"],
              [text("Goal savings planned", "लक्ष्य के लिए तय बचत"), 12100, "💜"],
            ].map(([label, value, icon]) => (
              <div className="sample-stat" key={String(label)}>
                <span className="text-xl">{icon}</span>
                <p className="mt-2 text-xs text-muted-foreground">{label}</p>
                <p className="mt-1 text-xl font-bold">{money(Number(value))}</p>
              </div>
            ))}
          </div>
        </>
      )}
      {(section === "home" || section === "money") && (
        <section className="finance-panel">
          <div className="flex flex-wrap justify-between gap-2">
            <h2 className="font-bold">
              {text("A little steadier, every month", "हर महीने थोड़ा बेहतर")}
            </h2>
            <span className="text-xs text-muted-foreground">
              {text("Income & spending · ₹", "कमाई और खर्च · ₹")}
            </span>
          </div>
          <div
            className="sample-chart"
            role="img"
            aria-label={text(
              "Sample monthly income and spending, July to December 2026",
              "जुलाई से दिसंबर 2026 की नमूना कमाई और खर्च",
            )}
          >
            {SAMPLE_MONTHS.map((m) => (
              <div className="sample-chart-month" key={m.month}>
                <div className="sample-bar-pair">
                  <div className="sample-income-bar" style={{ height: `${m.income / 650}%` }} />
                  <div className="sample-spend-bar" style={{ height: `${m.spending / 650}%` }} />
                </div>
                <span>{m.month}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {text(
              "Green: income · Orange: spending. Six fictional months, not your records.",
              "हरा: कमाई · नारंगी: खर्च। छह काल्पनिक महीने, आपके रिकॉर्ड नहीं।",
            )}
          </p>
          {section === "money" && (
            <p className="mt-4 rounded-xl bg-warning-soft p-4 text-sm">
              {text(
                "December spending is ₹5,450 below this family's September–November average of ₹37,900. Based on three fictional months.",
                "दिसंबर का खर्च सितंबर–नवंबर के ₹37,900 औसत से ₹5,450 कम है। तीन काल्पनिक महीनों पर आधारित।",
              )}
            </p>
          )}
        </section>
      )}
      {(section === "home" || section === "money") && !compact && (
        <section className="finance-panel">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold">{text("Everyday spending", "रोज़मर्रा का खर्च")}</h2>
            {interactive && (
              <Button onClick={() => setEntryOpen(true)}>
                <Plus size={18} />
                {text("Add sample expense", "नमूना खर्च जोड़ें")}
              </Button>
            )}
          </div>
          {SAMPLE_EXPENSES.map((e) => (
            <div className="sample-row" key={e.id}>
              <span className="sample-icon">{e.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{lang === "hi" ? e.hi : e.name}</p>
                <p className="text-xs text-muted-foreground">
                  {e.date} · {text("Sample", "नमूना")}
                </p>
              </div>
              <strong className="text-sm">{money(e.amount)}</strong>
            </div>
          ))}
          {extra > 0 && (
            <div className="sample-row">
              <span className="sample-icon">🧾</span>
              <span className="min-w-0 flex-1 text-sm">
                {text("Expenses added in this demo", "डेमो में जोड़े गए खर्च")}
              </span>
              <strong className="text-sm">{money(extra)}</strong>
            </div>
          )}
        </section>
      )}
      {(section === "home" || section === "goals") && !compact && (
        <section className="finance-panel">
          <h2 className="font-bold">
            {text("For the things your family cares about", "परिवार की ज़रूरतों के लिए")}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {SAMPLE_GOALS.map((g) => (
              <article className="sample-goal" key={g.name}>
                <span className="text-2xl">{g.icon}</span>
                <h3 className="mt-3 font-semibold text-sm">{lang === "hi" ? g.hi : g.name}</h3>
                <p className="mt-2 text-xs">
                  {money(g.saved)} / {money(g.target)}
                </p>
                <progress
                  aria-label={`${g.name} sample progress`}
                  className="mt-3 h-2 w-full"
                  value={g.saved}
                  max={g.target}
                />
                <p className="mt-3 text-xs">
                  {money(g.monthly)}{" "}
                  {text(
                    "planned per month · 0% assumed return",
                    "मासिक योजना · 0% अनुमानित रिटर्न",
                  )}
                </p>
              </article>
            ))}
          </div>
          {section === "goals" && (
            <>
              <h3 className="mt-6 text-sm font-semibold">
                {text("Start with a local-life plan", "अपनी ज़िंदगी का प्लान चुनें")}
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {LOCAL_PLANS.map((p) => (
                  <span className="finance-badge" key={p.name}>
                    {p.icon} {lang === "hi" ? p.hi : p.name}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                {text(
                  "Planning templates only, not product recommendations or guaranteed returns.",
                  "सिर्फ योजना के नमूने, निवेश की सलाह या रिटर्न की गारंटी नहीं।",
                )}
              </p>
            </>
          )}
        </section>
      )}
      {section === "bills" && (
        <section className="finance-panel">
          <h2 className="font-bold">{text("Your next due dates", "आने वाली तारीखें")}</h2>
          <p className="mt-2 text-xs text-muted-foreground">
            {text(
              "Sample reminder timing: 7 days, 1 day and today. This demo sends no notifications.",
              "नमूना रिमाइंडर: 7 दिन पहले, 1 दिन पहले और आज। डेमो कोई सूचना नहीं भेजता।",
            )}
          </p>
          {SAMPLE_BILLS.map((b) => (
            <div className="sample-row" key={b.id}>
              <span className="sample-icon">{b.icon}</span>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold">{lang === "hi" ? b.hi : b.name}</h3>
                <p className="text-xs text-muted-foreground">{lang === "hi" ? b.dueHi : b.due}</p>
                <p className="mt-1 text-sm">{money(b.amount)}</p>
              </div>
              {paid.includes(b.id) ? (
                <span className="finance-badge">
                  <Check size={14} />
                  {text("Paid", "भुगतान हुआ")}
                </span>
              ) : interactive ? (
                <Button size="sm" variant="outline" onClick={() => setPaid([...paid, b.id])}>
                  {text("Mark paid", "भुगतान दर्ज करें")}
                </Button>
              ) : (
                <span className="finance-badge">{text("Upcoming", "आने वाला")}</span>
              )}
            </div>
          ))}
        </section>
      )}
      {section === "investments" && (
        <section className="finance-panel">
          <h2 className="font-bold">
            {text("A picture of what you own", "आपकी संपत्ति की तस्वीर")}
          </h2>
          <p className="mt-2 text-xs text-muted-foreground">
            {text(
              "Illustrative values only · Sample prices dated 27 Dec 2026 · Not live market data",
              "सिर्फ उदाहरण · नमूना कीमतें: 27 दिसंबर 2026 · लाइव बाज़ार डेटा नहीं",
            )}
          </p>
          {[
            ["🏦", text("Fixed deposits", "फिक्स्ड डिपॉज़िट"), 120000, 120000],
            ["🌱", text("Mutual funds", "म्यूचुअल फंड"), 80000, 88000],
            ["✨", text("Gold ETF", "गोल्ड ETF"), 40000, 44000],
            ["📈", text("Stocks", "शेयर"), 30000, 28000],
            ["📮", text("Other savings", "अन्य बचत"), 20000, 20000],
          ].map(([icon, name, invested, value]) => (
            <div className="sample-row" key={String(name)}>
              <span className="sample-icon">{icon}</span>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold">{name}</h3>
                <p className="text-xs text-muted-foreground">
                  {text("Invested", "निवेश")} {money(Number(invested))}
                </p>
              </div>
              <strong className="text-sm">{money(Number(value))}</strong>
            </div>
          ))}
          <p className="mt-4 rounded-xl bg-accent p-4 text-sm">
            {text(
              "Sample total: ₹3,00,000 · Invested: ₹2,90,000 · Gain: ₹10,000. FDs are 40% of the sample portfolio.",
              "नमूना कुल: ₹3,00,000 · निवेश: ₹2,90,000 · लाभ: ₹10,000। FD का हिस्सा 40% है।",
            )}
          </p>
        </section>
      )}
      {section === "profile" && (
        <section className="finance-panel">
          <ShieldCheck className="text-primary" size={30} />
          <h2 className="mt-4 font-bold">
            {text("You choose what stays in your account", "आप चुनें कि खाते में क्या रखें")}
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              text("Income & expenses", "कमाई और खर्च"),
              text("Goals", "लक्ष्य"),
              text("Bills", "बिल"),
              text("Portfolio", "पोर्टफोलियो"),
              text("Family details", "परिवार की जानकारी"),
              text("Notifications", "सूचनाएँ"),
            ].map((name) => (
              <div key={name} className="rounded-xl border bg-muted p-4 text-sm">
                {name}
                <span className="mt-2 block text-xs text-muted-foreground">
                  {text("Off until you consent · Illustration", "आपकी अनुमति तक बंद · उदाहरण")}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm">
            {text(
              "Separate consent, consent history, data download and account deletion. This demonstration does not change your choices.",
              "अलग-अलग अनुमति, अनुमति का इतिहास, डेटा डाउनलोड और खाता हटाना। यह डेमो आपकी पसंद नहीं बदलता।",
            )}
          </p>
        </section>
      )}
      {interactive && section !== "home" && section !== "money" && (
        <Button className="justify-self-start" onClick={() => setEntryOpen(true)}>
          <Plus size={18} />
          {text("Add sample expense", "नमूना खर्च जोड़ें")}
        </Button>
      )}
      {entryOpen && (
        <form
          className="finance-panel grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(amount);
            if (n > 0 && Number.isFinite(n)) {
              setExtra(extra + n);
              setAmount("");
              setEntryOpen(false);
              setMessage(
                text(
                  "Sample expense added. It is not saved to any account.",
                  "नमूना खर्च जोड़ा गया। किसी खाते में सेव नहीं हुआ।",
                ),
              );
            }
          }}
        >
          <h2 className="font-bold">{text("Try a quick expense", "जल्दी खर्च दर्ज करें")}</h2>
          <label className="finance-label">
            {text("Amount (₹)", "राशि (₹)")}
            <input
              autoFocus
              className="finance-input"
              type="number"
              inputMode="decimal"
              required
              min="0.01"
              max="1000000"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <div role="radiogroup" aria-label={text("Sample category", "नमूना श्रेणी")}>
            {[
              ["food", "🥕", text("Food", "खाना")],
              ["transport", "🚌", text("Travel", "यात्रा")],
              ["health", "💊", text("Health", "स्वास्थ्य")],
            ].map(([value, icon, label]) => (
              <Button
                type="button"
                key={value}
                role="radio"
                aria-checked={category === value}
                variant={category === value ? "default" : "outline"}
                className="mr-2 mb-2"
                onClick={() => setCategory(value ?? "food")}
              >
                {icon} {label}
              </Button>
            ))}
          </div>
          <Button type="submit">{text("Save sample expense", "नमूना खर्च सेव करें")}</Button>
          <Button type="button" variant="ghost" onClick={() => setEntryOpen(false)}>
            {text("Cancel", "रद्द करें")}
          </Button>
        </form>
      )}
      {message && (
        <p role="status" className="rounded-xl bg-success-soft p-4 text-sm">
          {message}
        </p>
      )}
    </div>
  );
}

export function SamplePreview({ section }: { section: DemoSection }) {
  const { lang } = useLang();
  return (
    <div className="grid gap-5">
      <section className="rounded-2xl border bg-accent p-5">
        <p className="font-semibold">
          {lang === "hi"
            ? "पहले देखें, फिर अपना खाता बनाएँ"
            : "See what it does before you sign up"}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {lang === "hi"
            ? "नीचे काल्पनिक नमूने हैं। आपके रिकॉर्ड साइन-इन और सुरक्षा जाँच के बाद ही खुलते हैं।"
            : "These are fictional examples. Your own records stay behind sign-in and your authenticator."}
        </p>
        <Button asChild className="mt-4">
          <Link to="/demo" search={{ page: section }} preload={false}>
            {lang === "hi" ? "डेमो आज़माएँ" : "Try the demo"}
            <ArrowUpRight size={16} />
          </Link>
        </Button>
      </section>
      <DemoPanels section={section} />
    </div>
  );
}
