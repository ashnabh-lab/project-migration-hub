import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Plus } from "lucide-react";
import { Workspace, Panel, Stat, DataStatus, ConsentNeeded } from "@/components/app/Workspace";
import { usePlanning } from "@/components/app/use-planning";
import { metadata } from "@/components/app/page-metadata";
import { EntrySheet } from "@/components/app/EntrySheet";
import { Button } from "@/components/ui/button";
import { getTrends } from "@/lib/finance.functions";
import {
  monthSeries,
  yearSeries,
  lastMonths,
  compareWithAverage,
  unusualSpends,
  type MonthRow,
} from "@/lib/trends";
import { formatINR, monthStart, formatMonth } from "@/lib/format";
export const Route = createFileRoute("/money")({
  validateSearch: z.object({ view: z.string().optional() }),
  head: () =>
    metadata(
      "Trends",
      "Monthly and yearly income, spending and savings trends based on your records.",
    ),
  component: Page,
});
function Page() {
  return (
    <Workspace
      title="See the story in your numbers"
      subtitle="Your patterns, your baseline. No comparisons with anyone else."
    >
      <Trends />
    </Workspace>
  );
}
function Trends() {
  const q = usePlanning();
  const [open, setOpen] = useState(false);
  const fn = useServerFn(getTrends);
  const has = q.data?.consents.some((c) => c.data_type === "transactions" && c.granted);
  const details = useQuery({
    queryKey: ["trend-details", q.data?.today],
    queryFn: () => fn({ data: { today: q.data?.today ?? "" } }),
    enabled: !!has,
    retry: false,
  });
  const { view } = Route.useSearch();
  const navigate = Route.useNavigate();
  if (!q.data) return <DataStatus query={q} />;
  if (!has) return <ConsentNeeded type="transactions" />;
  const d = q.data,
    current = monthStart(d.today),
    rows = d.totals as MonthRow[];
  const points = view === "yearly" ? yearSeries(rows) : monthSeries(rows, lastMonths(current, 12));
  const observed = new Set(rows.map((r) => (view === "yearly" ? r.month.slice(0, 4) : r.month)));
  const enough = observed.size >= 2;
  const comparison = compareWithAverage(rows, current);
  const unusual = details.data ? unusualSpends(details.data.entries, rows, current) : [];
  const currentRows = rows.filter((r) => r.month === current);
  const count = currentRows.reduce((s, r) => s + r.entries, 0);
  const spend = currentRows.filter((r) => r.kind === "expense").reduce((s, r) => s + r.total, 0);
  const categories = [...new Set(rows.filter((r) => r.kind === "expense").map((r) => r.category))];
  const catPoints = points.map((p) => ({
    ...p,
    ...Object.fromEntries(
      categories.map((c) => [
        c,
        rows
          .filter(
            (r) =>
              r.kind === "expense" &&
              r.category === c &&
              (view === "yearly" ? r.month.startsWith(p.month.slice(0, 4)) : r.month === p.month),
          )
          .reduce((s, r) => s + r.total, 0),
      ]),
    ),
  }));
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button
            variant={view !== "yearly" ? "default" : "outline"}
            onClick={() => void navigate({ search: { view: "monthly" } })}
          >
            Monthly
          </Button>
          <Button
            variant={view === "yearly" ? "default" : "outline"}
            onClick={() => void navigate({ search: { view: "yearly" } })}
          >
            Yearly
          </Button>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus size={16} />
          Add income or spending
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Recorded spending this month"
          value={formatINR(spend)}
          note={`${count} recorded entries this month`}
        />
        <Stat
          label="Periods with records"
          value={String(observed.size)}
          note={view === "yearly" ? "Years with recorded entries" : "Months with recorded entries"}
        />
        <Stat
          label="Comparison baseline"
          value={`${comparison.monthsWithData}/3 months`}
          note="Your own previous three months"
        />
      </div>
      <Panel
        title="Income & spending"
        description="Totals are calculated from your recorded entries. Missing months are not treated as proof of zero activity. Current periods are incomplete."
      >
        {enough ? (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={points}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="month"
                  tickFormatter={(v) =>
                    view === "yearly" ? String(v).slice(0, 4) : formatMonth(String(v))
                  }
                  fontSize={11}
                />
                <YAxis fontSize={11} />
                <Tooltip formatter={(v) => formatINR(Number(v))} />
                <Legend />
                <Bar name="Income" dataKey="income" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                <Bar name="Spending" dataKey="spend" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="rounded-xl bg-muted p-5 text-sm">
            Add entries in at least two {view === "yearly" ? "years" : "months"} to see a trend. You
            currently have {observed.size}.
          </p>
        )}
      </Panel>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Savings rate"
          description="The share of recorded income left after spending. No rate is shown where income is zero."
        >
          {enough ? (
            <div className="h-56">
              <ResponsiveContainer>
                <LineChart data={points}>
                  <XAxis
                    dataKey="month"
                    tickFormatter={(v) => String(v).slice(0, 7)}
                    fontSize={10}
                  />
                  <YAxis unit="%" fontSize={10} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Line
                    dataKey="rate"
                    name="Savings rate"
                    stroke="var(--primary)"
                    strokeWidth={3}
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Not enough recorded periods yet.</p>
          )}
        </Panel>
        <Panel
          title="Spending by category"
          description="Monthly or yearly totals by the categories you used."
        >
          {enough ? (
            <div className="h-56">
              <ResponsiveContainer>
                <BarChart data={catPoints}>
                  <XAxis
                    dataKey="month"
                    tickFormatter={(v) => String(v).slice(0, 7)}
                    fontSize={10}
                  />
                  <YAxis fontSize={10} />
                  <Tooltip formatter={(v) => formatINR(Number(v))} />
                  {categories.map((c, i) => (
                    <Bar
                      key={c}
                      stackId="categories"
                      name={c}
                      dataKey={c}
                      fill={`var(--chart-${(i % 5) + 1})`}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Record at least two periods to compare category totals.
            </p>
          )}
        </Panel>
      </div>
      <Panel
        title="What changed?"
        description={`Based on your spending in ${comparison.previous.map((m) => formatMonth(m, "en", true)).join(", ")}. Rising means at least 20% and ₹500 above that average.`}
      >
        {!comparison.enough ? (
          <p className="text-sm text-muted-foreground">
            There are spending records in {comparison.monthsWithData} of the three earlier months.
            No rising-category trend is shown until all three have records.
          </p>
        ) : comparison.items.filter((c) => c.rising).length === 0 ? (
          <p className="text-sm">No category meets the rising-spending threshold.</p>
        ) : (
          <div className="grid gap-3">
            {comparison.items
              .filter((c) => c.rising)
              .map((c) => (
                <p key={c.category} className="rounded-lg bg-warning-soft p-4 text-sm">
                  {c.category}: spending is {c.changePct}% higher than your own 3-month average of{" "}
                  {formatINR(c.average)}. This month: {formatINR(c.current)}.
                </p>
              ))}
          </div>
        )}
      </Panel>
      <Panel
        title="Unusual spends"
        description="At least twice your typical spend in that category and ₹500 higher, based on at least five earlier entries across the previous three months. Up to 200 largest current-month entries are checked."
      >
        {details.isError ? (
          <p role="alert">Unable to check unusual entries.</p>
        ) : unusual.length ? (
          unusual.map((e) => (
            <p key={e.id} className="mt-3 text-sm">
              {formatINR(e.amount)} in {e.category} on {e.occurred_on} is above your usual{" "}
              {formatINR(e.usual)} per entry, based on {e.basedOn} earlier entries.
            </p>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            No supported unusual-spend flag. More history may be needed.
          </p>
        )}
      </Panel>
      <EntrySheet open={open} onOpenChange={setOpen} />
    </div>
  );
}
