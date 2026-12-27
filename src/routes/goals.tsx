import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Workspace, Panel, Stat, DataStatus, ConsentNeeded } from "@/components/app/Workspace";
import { usePlanning } from "@/components/app/use-planning";
import { metadata } from "@/components/app/page-metadata";
import { Button } from "@/components/ui/button";
import { LOCAL_PLANS } from "@/lib/demo-data";
import { useLang } from "@/lib/i18n";
import {
  saveGoal,
  saveChallenge,
  savePlanningSettings,
  removePlanningItem,
} from "@/lib/planning.functions";
import { addToGoal } from "@/lib/finance.functions";
import {
  monthlySaving,
  monthsUntil,
  emergencyTarget,
  challengeStreak,
  ASSETS,
} from "@/lib/planning";
import { compareWithAverage, type MonthRow } from "@/lib/trends";
import { formatINR, monthStart } from "@/lib/format";
export const Route = createFileRoute("/goals")({
  head: () =>
    metadata(
      "Goals & savings",
      "Goal calculations with clear assumptions, emergency fund targets and monthly challenges.",
    ),
  component: Page,
});
function Page() {
  return (
    <Workspace
      title="Give your savings a purpose"
      subtitle="A plan for the things that matter, with assumptions you can see and change."
    >
      <Goals />
    </Workspace>
  );
}
function Goals() {
  const { lang } = useLang();
  const q = usePlanning(),
    qc = useQueryClient();
  const saveFn = useServerFn(saveGoal),
    challengeFn = useServerFn(saveChallenge),
    settingsFn = useServerFn(savePlanningSettings),
    addFn = useServerFn(addToGoal),
    removeFn = useServerFn(removePlanningItem);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    target: "",
    saved: "0",
    date: "",
    rate: "0",
    planned: "0",
  });
  const [challenge, setChallenge] = useState(""),
    [months, setMonths] = useState("6");
  const refresh = () => qc.invalidateQueries({ queryKey: ["planning"] });
  const save = useMutation({
    mutationFn: () =>
      saveFn({
        data: {
          id: editing,
          goal: {
            name: form.name,
            target: Number(form.target),
            saved: Number(form.saved),
            targetDate: form.date,
            annualReturn: Number(form.rate),
            plannedMonthly: Number(form.planned),
          },
        },
      }),
    onSuccess: async () => {
      setEditing(null);
      setForm({ name: "", target: "", saved: "0", date: "", rate: "0", planned: "0" });
      await refresh();
    },
  });
  const c = useMutation({
    mutationFn: () =>
      challengeFn({ data: { month: q.data?.today ?? "", target: Number(challenge) } }),
    onSuccess: refresh,
  });
  const e = useMutation({
    mutationFn: () => {
      const mix = Object.fromEntries(ASSETS.map((a) => [a, a === "fd" ? 100 : 0]));
      const existing = q.data?.settings?.target_mix;
      return settingsFn({
        data: {
          emergencyMonths: Number(months),
          mix:
            existing &&
            typeof existing === "object" &&
            !Array.isArray(existing) &&
            Object.keys(existing).length
              ? (existing as Record<(typeof ASSETS)[number], number>)
              : (mix as Record<(typeof ASSETS)[number], number>),
        },
      });
    },
    onSuccess: refresh,
  });
  const add = useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: number }) => addFn({ data: { id, amount } }),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => removeFn({ data: { table: "goals", id } }),
    onSuccess: refresh,
  });
  if (!q.data) return <DataStatus query={q} />;
  const d = q.data;
  if (!d.consents.some((c) => c.data_type === "goals" && c.granted))
    return <ConsentNeeded type="goals" />;
  const rows = d.totals as MonthRow[],
    comparison = compareWithAverage(rows, monthStart(d.today));
  const avg = comparison.enough ? comparison.items.reduce((s, c) => s + c.average, 0) : null;
  const net: Record<string, number> = {};
  for (const r of rows)
    net[r.month] = (net[r.month] ?? 0) + (r.kind === "income" ? r.total : -r.total);
  const streak = challengeStreak(d.challenges, net, d.today);
  const current = d.challenges.find((c) => c.month === monthStart(d.today));
  return (
    <div className="grid gap-6">
      <Panel
        title={lang === "hi" ? "अपनी ज़िंदगी का प्लान चुनें" : "Start with a local-life plan"}
        description="Templates only. Set your own amount and date; no scheme terms or returns are assumed. Use Bills & calendar for due-date reminders."
      >
        <div className="flex flex-wrap gap-2">
          {LOCAL_PLANS.map((p) => (
            <Button
              variant="outline"
              key={p.name}
              onClick={() => {
                setEditing(null);
                setForm({
                  name: lang === "hi" ? p.hi : p.name,
                  target: "",
                  saved: "0",
                  date: "",
                  rate: "0",
                  planned: "0",
                });
              }}
            >
              {p.icon} {lang === "hi" ? p.hi : p.name}
            </Button>
          ))}
        </div>
      </Panel>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Saved towards your goals"
          value={formatINR(d.goals.reduce((s, g) => s + g.saved_amount, 0))}
        />
        <Stat
          label="Monthly challenge streak"
          value={`${streak} months`}
          note="Consecutive targets met by recorded net savings"
        />
        <Stat
          label="Emergency-fund target"
          value={
            avg === null
              ? "More history needed"
              : formatINR(emergencyTarget(avg, d.settings?.emergency_months ?? 6))
          }
          note={`${d.settings?.emergency_months ?? 6} months of your average recorded expenses`}
        />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <Panel
          title="Your goals"
          description="Returns are assumptions, not guarantees. Contributions are assumed at each month’s end; taxes, fees and inflation are not included."
        >
          {d.goals.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No goals yet. Add the first thing you want to save for.
            </p>
          ) : (
            d.goals.map((g) => {
              const m = g.target_date ? monthsUntil(d.today, g.target_date) : 0;
              const calc = monthlySaving(g.target_amount, g.saved_amount, m, g.assumed_return);
              const shortfall = Math.max(0, calc.required - g.planned_monthly);
              return (
                <div key={g.id} className="mt-4 rounded-xl border p-4">
                  <div className="flex justify-between gap-3">
                    <h3 className="font-semibold">{g.name}</h3>
                    <span className="finance-badge">
                      {Math.min(100, Math.round((g.saved_amount / g.target_amount) * 100))}% saved
                    </span>
                  </div>
                  <p className="mt-3 text-sm">
                    {formatINR(g.saved_amount)} of {formatINR(g.target_amount)}
                  </p>
                  <progress
                    aria-label={`${g.name} progress`}
                    className="mt-3 h-2 w-full"
                    value={Math.min(g.saved_amount, g.target_amount)}
                    max={g.target_amount}
                  />
                  <p className="mt-3 text-sm font-semibold">
                    {formatINR(calc.required)} {calc.dueNow ? "needed now" : "needed per month"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Assumed return: {g.assumed_return}% per year · {m} months · Target date:{" "}
                    {g.target_date ?? "not set"}
                  </p>
                  <p className="mt-2 text-xs">
                    Planned: {formatINR(g.planned_monthly)}/month ·{" "}
                    {shortfall > 0
                      ? `${formatINR(shortfall)} monthly shortfall`
                      : "Monthly plan meets the calculated target"}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditing(g.id);
                        setForm({
                          name: g.name,
                          target: String(g.target_amount),
                          saved: String(g.saved_amount),
                          date: g.target_date ?? "",
                          rate: String(g.assumed_return),
                          planned: String(g.planned_monthly),
                        });
                      }}
                    >
                      Edit assumptions
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const amount = window.prompt("Amount saved towards this goal (₹)");
                        if (amount && Number(amount) > 0)
                          add.mutate({ id: g.id, amount: Number(amount) });
                      }}
                    >
                      Add savings
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (window.confirm("Delete this goal?")) remove.mutate(g.id);
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </Panel>
        <Panel title={editing ? "Edit goal & assumptions" : "Create a savings goal"}>
          <form
            className="mt-5 grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            {(
              [
                ["name", "Goal name", "text"],
                ["target", "Target amount (₹)", "number"],
                ["saved", "Already saved (₹)", "number"],
                ["date", "Target date", "date"],
                ["rate", "Assumed annual return (%)", "number"],
                ["planned", "Planned monthly saving (₹)", "number"],
              ] as const
            ).map(([key, label, type]) => (
              <label key={key} className="finance-label">
                {label}
                <input
                  className="finance-input"
                  type={type}
                  required
                  min={key === "rate" || key === "saved" || key === "planned" ? 0 : undefined}
                  max={key === "rate" ? 30 : undefined}
                  step={type === "number" ? "any" : undefined}
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                />
              </label>
            ))}
            <p className="text-xs text-muted-foreground">
              0% is the default assumption. You can change it; no return is promised.
            </p>
            <Button type="submit" disabled={save.isPending}>
              Save goal
            </Button>
          </form>
        </Panel>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Emergency fund"
          description={
            avg === null
              ? "Needs expense records in each of your previous three months."
              : `Based on your own previous three months: average ${formatINR(avg)} in recorded expenses per month.`
          }
        >
          <label className="finance-label">
            Months of expenses
            <input
              className="finance-input"
              type="number"
              min="1"
              max="24"
              value={months}
              onChange={(e) => setMonths(e.target.value)}
            />
          </label>
          <Button className="mt-4" variant="outline" onClick={() => e.mutate()}>
            Save emergency target
          </Button>
        </Panel>
        <Panel
          title="A small monthly challenge"
          description="Completion uses recorded income minus recorded expenses, not a self-declared streak."
        >
          <p className="text-sm">
            This month’s recorded net savings: {formatINR(net[monthStart(d.today)] ?? 0)}.{" "}
            {current ? `Target: ${formatINR(current.target)}.` : "No challenge set yet."}
          </p>
          <label className="finance-label mt-4">
            Monthly saving target (₹)
            <input
              className="finance-input"
              type="number"
              min="1"
              value={challenge}
              onChange={(e) => setChallenge(e.target.value)}
            />
          </label>
          <Button className="mt-4" onClick={() => c.mutate()}>
            Set this month’s challenge
          </Button>
        </Panel>
      </div>
      {[save, c, e, add, remove].some((m) => m.isError) && (
        <p role="alert" className="text-destructive">
          Could not save. Check the amounts, date and your consent, then try again.
        </p>
      )}
    </div>
  );
}
