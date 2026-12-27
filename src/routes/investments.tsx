import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { Workspace, Panel, Stat, DataStatus, ConsentNeeded } from "@/components/app/Workspace";
import { usePlanning } from "@/components/app/use-planning";
import { metadata } from "@/components/app/page-metadata";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { saveHolding, removePlanningItem, savePlanningSettings } from "@/lib/planning.functions";
import { ASSETS, ASSET_LABELS, allocationDrift, parseHoldings, type Asset } from "@/lib/planning";
import { formatINR } from "@/lib/format";
export const Route = createFileRoute("/investments")({
  head: () =>
    metadata(
      "Portfolio",
      "Your manually recorded holdings, dated prices, gains, asset mix and concentration.",
    ),
  component: Page,
});
function Page() {
  return (
    <Workspace
      title="Know what you own"
      subtitle="A transparent view of your portfolio. Manual records, no hidden price assumptions."
    >
      <Portfolio />
    </Workspace>
  );
}
function Portfolio() {
  const q = usePlanning(),
    qc = useQueryClient(),
    fn = useServerFn(saveHolding),
    removeFn = useServerFn(removePlanningItem),
    mixFn = useServerFn(savePlanningSettings);
  const [f, setF] = useState({
    name: "",
    type: "stocks",
    units: "1",
    invested: "",
    price: "",
    date: "",
    source: "sample",
  });
  const [imported, setImported] = useState<ReturnType<typeof parseHoldings>>([]),
    [error, setError] = useState("");
  const [mix, setMix] = useState<Record<Asset, string>>({
    stocks: "40",
    mutual_funds: "30",
    gold_etf: "10",
    fd: "20",
    other: "0",
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["planning"] });
  const save = useMutation({
    mutationFn: () =>
      fn({
        data: {
          rows: [
            {
              name: f.name,
              assetType: f.type as Asset,
              units: Number(f.units),
              invested: Number(f.invested),
              price: Number(f.price),
              priceDate: f.date,
              priceSource: f.source as "sample" | "manual",
            },
          ],
        },
      }),
    onSuccess: async () => {
      setF({ ...f, name: "", invested: "", price: "" });
      await refresh();
    },
  });
  const imp = useMutation({
    mutationFn: () => fn({ data: { rows: imported } }),
    onSuccess: async () => {
      setImported([]);
      await refresh();
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => removeFn({ data: { table: "portfolio_holdings", id } }),
    onSuccess: refresh,
  });
  const allocation = useMutation({
    mutationFn: () =>
      mixFn({
        data: {
          emergencyMonths: q.data?.settings?.emergency_months ?? 6,
          mix: Object.fromEntries(ASSETS.map((a) => [a, Number(mix[a])])) as Record<Asset, number>,
        },
      }),
    onSuccess: refresh,
  });
  if (!q.data) return <DataStatus query={q} />;
  const d = q.data;
  if (!d.consents.some((c) => c.data_type === "portfolio" && c.granted))
    return <ConsentNeeded type="portfolio" />;
  const value = d.holdings.reduce((s, h) => s + h.units * h.price, 0),
    invested = d.holdings.reduce((s, h) => s + h.invested, 0);
  const assets = ASSETS.map((a) => ({
    asset: a,
    name: ASSET_LABELS[a],
    value: d.holdings.filter((h) => h.asset_type === a).reduce((s, h) => s + h.units * h.price, 0),
  }));
  const current = Object.fromEntries(
    assets.map((a) => [a.asset, value ? (a.value / value) * 100 : 0]),
  );
  const target =
    d.settings?.target_mix &&
    typeof d.settings.target_mix === "object" &&
    !Array.isArray(d.settings.target_mix)
      ? (d.settings.target_mix as Record<string, number>)
      : {};
  const drift = value && Object.keys(target).length ? allocationDrift(current, target) : [];
  const largest = value
    ? Math.max(0, ...d.holdings.map((h) => ((h.units * h.price) / value) * 100))
    : 0;
  return (
    <div className="grid gap-6">
      <p className="rounded-xl border bg-secondary p-4 text-xs text-primary">
        No licensed price feed is connected. All values use your dated manual or explicitly labelled
        sample prices. These are not live quotes or investment recommendations.
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Recorded portfolio value"
          value={formatINR(value)}
          note="Based on prices shown below"
        />
        <Stat label="Invested amount" value={formatINR(invested)} />
        <Stat
          label="Gain / loss"
          value={formatINR(value - invested)}
          note={
            invested
              ? `${(((value - invested) / invested) * 100).toFixed(1)}% of invested amount`
              : "No invested amount recorded"
          }
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Asset mix"
          description="Mix is calculated from the recorded value, including any sample prices."
        >
          {value > 0 ? (
            <div className="h-60">
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={assets.filter((a) => a.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={3}
                  >
                    {assets
                      .filter((a) => a.value > 0)
                      .map((a, i) => (
                        <Cell key={a.asset} fill={`var(--chart-${i + 1})`} />
                      ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="my-8 text-sm text-muted-foreground">
              Add holdings to see your asset mix.
            </p>
          )}
          <div className="grid gap-2">
            {assets.map((a) => (
              <div key={a.asset} className="flex justify-between text-xs">
                <span>{a.name}</span>
                <span>{(current[a.asset] ?? 0).toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel
          title="Concentration & your target mix"
          description="An alert appears only when an asset class drifts more than 5 percentage points from the mix you chose."
        >
          <p className="mb-4 text-sm">
            Largest individual holding: {largest.toFixed(1)}% of recorded value.
          </p>
          {drift.map((a) => (
            <p key={a.asset} className="mb-2 rounded-lg bg-warning-soft p-3 text-xs">
              {ASSET_LABELS[a.asset]} is {Math.abs(a.delta).toFixed(1)} percentage points{" "}
              {a.delta > 0 ? "above" : "below"} your {a.target}% target. Current:{" "}
              {a.current.toFixed(1)}%.
            </p>
          ))}
          {!drift.length && (
            <p className="mb-4 text-xs text-muted-foreground">
              {Object.keys(target).length
                ? "No drift exceeds 5 percentage points."
                : "No saved target mix yet."}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            {ASSETS.map((a) => (
              <label key={a} className="finance-label">
                {ASSET_LABELS[a]} (%)
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="finance-input"
                  value={mix[a]}
                  onChange={(e) => setMix({ ...mix, [a]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <Button className="mt-4" variant="outline" onClick={() => allocation.mutate()}>
            Save target mix
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            Total must be 100%. This is your choice, not a suggested allocation.
          </p>
        </Panel>
      </div>
      <Panel
        title="Your holdings"
        description="Each price has a date and source. Gain/loss does not include dividends, tax or fees."
      >
        <div className="overflow-x-auto">
          <table className="finance-table">
            <thead>
              <tr>
                {["Asset", "Value", "Invested", "Gain / loss", "Price & date", ""].map((h, i) => (
                  <th key={i}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {d.holdings.map((h) => (
                <tr key={h.id}>
                  <td>
                    <p className="font-semibold">{h.name}</p>
                    <span className="text-muted-foreground">
                      {ASSET_LABELS[h.asset_type as Asset]} · {h.units} units
                    </span>
                  </td>
                  <td>{formatINR(h.units * h.price)}</td>
                  <td>{formatINR(h.invested)}</td>
                  <td>{formatINR(h.units * h.price - h.invested)}</td>
                  <td>
                    {formatINR(h.price)} · {h.price_date}
                    <br />
                    <span className="finance-badge mt-1">
                      {h.price_source === "sample" ? "SAMPLE PRICE" : "Manual price"}
                    </span>
                  </td>
                  <td>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (window.confirm("Delete this holding?")) remove.mutate(h.id);
                      }}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {d.holdings.length === 0 && (
            <p className="mt-4 text-sm text-muted-foreground">No holdings yet.</p>
          )}
        </div>
      </Panel>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Add a holding">
          <form
            className="mt-4 grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <label className="finance-label">
              Asset name
              <input
                className="finance-input"
                required
                value={f.name}
                onChange={(e) => setF({ ...f, name: e.target.value })}
              />
            </label>
            <label className="finance-label">
              Asset type
              <Select value={f.type} onValueChange={(type) => setF({ ...f, type })}>
                <SelectTrigger aria-label="Asset type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASSETS.map((a) => (
                    <SelectItem key={a} value={a}>
                      {ASSET_LABELS[a]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            {(
              [
                ["units", "Units", "number"],
                ["invested", "Invested amount (₹)", "number"],
                ["price", "Price per unit (₹)", "number"],
                ["date", "Price date", "date"],
              ] as const
            ).map(([key, label, type]) => (
              <label key={key} className="finance-label">
                {label}
                <input
                  className="finance-input"
                  required
                  type={type}
                  min={key === "units" ? 0.000001 : 0}
                  step={type === "number" ? "any" : undefined}
                  value={f[key]}
                  onChange={(e) => setF({ ...f, [key]: e.target.value })}
                />
              </label>
            ))}
            <label className="finance-label">
              Price source
              <Select value={f.source} onValueChange={(source) => setF({ ...f, source })}>
                <SelectTrigger aria-label="Price source">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sample">Sample — illustration only</SelectItem>
                  <SelectItem value="manual">Manual — entered by me</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <Button type="submit">Save holding</Button>
          </form>
        </Panel>
        <Panel
          title="Import holdings from CSV"
          description="Import up to 200 holdings at once. Review before saving; invalid rows are not silently dropped."
        >
          <p className="rounded-lg bg-muted p-3 font-mono text-[10px] break-all">
            name,asset_type,units,invested,price,price_date,price_source
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            asset_type: stocks, mutual_funds, gold_etf, fd, other. price_source: sample or manual.
            Dates: YYYY-MM-DD.
          </p>
          <label className="finance-label mt-5">
            Choose portfolio CSV
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 1000000) {
                  setError("Choose a CSV smaller than 1 MB.");
                  return;
                }
                try {
                  setImported(parseHoldings(await file.text()));
                  setError("");
                } catch (err) {
                  setError(err instanceof Error ? err.message : "CSV could not be read.");
                }
              }}
            />
          </label>
          {imported.length > 0 && (
            <>
              <p className="mt-4 text-sm">
                {imported.length} valid holdings ready. First: {imported[0]?.name}.
              </p>
              <Button className="mt-4" onClick={() => imp.mutate()}>
                Import {imported.length} holdings
              </Button>
            </>
          )}
          {error && (
            <p role="alert" className="mt-4 text-xs text-destructive">
              {error}
            </p>
          )}
        </Panel>
      </div>
      {[save, imp, remove, allocation].some((m) => m.isError) && (
        <p role="alert" className="text-destructive">
          Could not save. Check your inputs, consent and target total.
        </p>
      )}
    </div>
  );
}
