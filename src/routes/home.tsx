import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Target, Wallet, Bell } from "lucide-react";
import { Workspace, Panel, Stat, DataStatus } from "@/components/app/Workspace";
import { usePlanning } from "@/components/app/use-planning";
import { metadata } from "@/components/app/page-metadata";
import { formatINR, savingsRate, monthStart } from "@/lib/format";
export const Route = createFileRoute("/home")({
  head: () => metadata("Overview", "Your private financial overview, goals and upcoming bills."),
  component: Page,
});
function Page() {
  return (
    <Workspace
      title="A clearer view of your money"
      subtitle="Small steps, steady progress. Your financial life, in one place."
    >
      <Dashboard />
    </Workspace>
  );
}
function Dashboard() {
  const q = usePlanning();
  if (!q.data) return <DataStatus query={q} />;
  const d = q.data;
  const current = d.totals.filter((r) => r.month === monthStart(d.today));
  const income = current.filter((r) => r.kind === "income").reduce((s, r) => s + r.total, 0),
    spend = current.filter((r) => r.kind === "expense").reduce((s, r) => s + r.total, 0);
  const rate = savingsRate(income, spend);
  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Income this month" value={formatINR(income)} note="Based on recorded income" />
        <Stat
          label="Spending this month"
          value={formatINR(spend)}
          note="Based on recorded expenses"
        />
        <Stat
          label="Savings rate"
          value={rate === null ? "Not enough data" : `${rate}%`}
          note="Income kept after recorded spending"
        />
      </div>
      <Panel
        title="Make your next small move"
        description="Start with what you know. There’s no need to connect a bank account."
      >
        <div className="grid gap-4 md:grid-cols-3">
          {(
            [
              [
                "/money",
                "Understand your trends",
                "Record income and spending to see your own patterns.",
                Wallet,
              ],
              [
                "/goals",
                "Give your savings a purpose",
                "Set a goal and see the monthly saving it needs.",
                Target,
              ],
              [
                "/bills",
                "Stay ahead of due dates",
                "Plan bills, school fees and deposit maturities.",
                Bell,
              ],
            ] as const
          ).map(([to, title, text, Icon]) => (
            <Link key={to} to={to} className="rounded-xl border p-5 hover:bg-muted">
              <Icon size={22} className="text-primary" />
              <h3 className="mt-4 text-sm font-semibold">{title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{text}</p>
              <ArrowUpRight size={16} className="mt-4 text-primary" />
            </Link>
          ))}
        </div>
      </Panel>
      <Panel title="Your choices come first">
        <p className="mt-3 text-sm text-muted-foreground">
          Financial data starts switched off. Choose separate consent in Privacy & security, then
          add your own records. No sample money records are added to your account.
        </p>
        <Link to="/profile" className="mt-4 inline-block text-sm font-semibold text-primary">
          Review my privacy choices →
        </Link>
      </Panel>
    </div>
  );
}
