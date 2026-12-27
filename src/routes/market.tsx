import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import { Workspace, Panel } from "@/components/app/Workspace";
import { metadata } from "@/components/app/page-metadata";
import {
  readMarket,
  readAdminMarket,
  saveMarketDraft,
  approveMarketDraft,
} from "@/lib/planning.functions";
import { marketChange } from "@/lib/planning";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { lovable } from "@/integrations/lovable-client";
export const Route = createFileRoute("/market")({
  validateSearch: z.object({ years: z.number().optional() }),
  head: () =>
    metadata(
      "Market Insights",
      "Shared broad-market information with source dates and approved commentary, not personalised advice.",
    ),
  component: Page,
});
function Page() {
  return (
    <Workspace
      title="Context, not predictions"
      subtitle="The same broad-market information for everyone. Never a recommendation to buy, sell or hold."
      publicPage
    >
      <Market />
    </Workspace>
  );
}
function Market() {
  const fn = useServerFn(readMarket),
    adminFn = useServerFn(readAdminMarket),
    draftFn = useServerFn(saveMarketDraft),
    approveFn = useServerFn(approveMarketDraft),
    qc = useQueryClient();
  const { data: session } = lovable.auth.useSession();
  const q = useQuery({ queryKey: ["market"], queryFn: () => fn(), retry: false }),
    admin = useQuery({
      queryKey: ["market-admin", session?.user.id],
      queryFn: () => adminFn(),
      enabled: !!session,
      retry: false,
    });
  const { years: raw } = Route.useSearch(),
    navigate = Route.useNavigate();
  const years = [1, 3, 5, 10].includes(raw ?? 0) ? (raw ?? 1) : 1;
  const [f, setF] = useState({ topic: "inflation", body: "", source: "", url: "", date: "" });
  const draft = useMutation({
    mutationFn: () =>
      draftFn({
        data: {
          topic: f.topic as "inflation" | "interest_rates" | "global_events",
          body: f.body,
          source: f.source,
          sourceUrl: f.url,
          asOf: f.date,
        },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["market-admin"] }),
  });
  const approve = useMutation({
    mutationFn: (id: string) => approveFn({ data: { id } }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["market"] });
      await qc.invalidateQueries({ queryKey: ["market-admin"] });
    },
  });
  if (!q.data)
    return (
      <p className="finance-panel">
        {q.isError
          ? "Market information could not be loaded."
          : "Loading shared market information…"}
      </p>
    );
  const labels = { broad_index: "Broad index", gold: "Gold", debt: "Debt" };
  const series = ["broad_index", "gold", "debt"] as const;
  const data = q.data.points.filter((p) => p.sample);
  const dates = [...new Set(data.map((p) => p.observed_on))].sort();
  const chart = dates.slice(-(years + 1)).map((date) => ({
    date,
    ...Object.fromEntries(
      series.map((s) => [
        s,
        data.find((p) => p.series === s && p.observed_on === date)?.value ?? null,
      ]),
    ),
  }));
  return (
    <div className="grid gap-6">
      <div className="rounded-xl border bg-warning-soft p-5">
        <p className="font-semibold text-sm">SAMPLE MARKET HISTORY — NOT ACTUAL RETURNS</p>
        <p className="mt-2 text-xs leading-relaxed">
          No licensed historical data source is connected. These synthetic index values illustrate
          how the charts work. Source: Synthetic illustration. Dates: 27 Dec 2016–27 Dec 2026. Do
          not use them to make financial decisions.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {[1, 3, 5, 10].map((n) => (
          <Button
            key={n}
            variant={n === years ? "default" : "outline"}
            onClick={() => void navigate({ search: { years: n } })}
          >
            {n} {n === 1 ? "year" : "years"}
          </Button>
        ))}
      </div>
      <Panel
        title="Broad-market perspective"
        description="Illustrative indexed series, starting at 100. General information only, not personalised investment advice."
      >
        <div className="h-80">
          <ResponsiveContainer>
            <LineChart data={chart}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="date" tickFormatter={(v) => String(v).slice(0, 4)} fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip />
              <Legend />
              {series.map((s, i) => (
                <Line
                  key={s}
                  name={labels[s]}
                  dataKey={s}
                  stroke={`var(--chart-${i + 1})`}
                  strokeWidth={3}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <div className="grid gap-4 sm:grid-cols-3">
        {series.map((s) => {
          const c = marketChange(
            data
              .filter((p) => p.series === s)
              .map((p) => ({ observed_on: p.observed_on, value: Number(p.value) })),
            years,
          );
          return (
            <Panel key={s} title={labels[s]}>
              <span className="finance-badge mt-3">SYNTHETIC SAMPLE</span>
              <p className="mt-4 text-2xl font-bold">
                {c ? `${c.percent.toFixed(1)}%` : "Not enough history"}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {c
                  ? `Illustrative ${years}-year cumulative change. Based on ${c.start} to ${c.end}.`
                  : "This period needs more source-dated observations."}
              </p>
              <p className="mt-2 text-[10px]">Source: Synthetic illustration — not market data.</p>
            </Panel>
          );
        })}
      </div>
      <Panel
        title="Approved commentary"
        description="Inflation, interest rates and global events. Every note needs approval before it appears here."
      >
        {q.data.commentary.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No approved commentary yet. Nothing is published automatically.
          </p>
        ) : (
          q.data.commentary.map((c) => (
            <article key={c.id} className="mt-4 rounded-xl border p-4">
              <p className="finance-badge">{c.topic.replaceAll("_", " ")}</p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{c.body}</p>
              <p className="mt-3 text-xs">
                As of {c.as_of} · Approved {c.approved_at?.slice(0, 10)} ·{" "}
                <a
                  href={c.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary underline"
                >
                  {c.source}
                </a>
              </p>
            </article>
          ))
        )}
      </Panel>
      {admin.data?.admin && (
        <Panel
          title="Admin review & publication"
          description="Draft first, approve separately. Keep commentary broad and factual; never name a security to buy, sell or hold."
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              draft.mutate();
            }}
            className="grid gap-4 mt-4"
          >
            <label className="finance-label">
              Topic
              <Select value={f.topic} onValueChange={(topic) => setF({ ...f, topic })}>
                <SelectTrigger aria-label="Commentary topic">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="inflation">Inflation</SelectItem>
                  <SelectItem value="interest_rates">Interest rates</SelectItem>
                  <SelectItem value="global_events">Global events</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <label className="finance-label">
              General-information commentary
              <textarea
                className="finance-input h-32"
                required
                minLength={20}
                maxLength={1500}
                value={f.body}
                onChange={(e) => setF({ ...f, body: e.target.value })}
              />
            </label>
            <label className="finance-label">
              Source name
              <input
                required
                className="finance-input"
                value={f.source}
                onChange={(e) => setF({ ...f, source: e.target.value })}
              />
            </label>
            <label className="finance-label">
              Source URL
              <input
                required
                type="url"
                className="finance-input"
                value={f.url}
                onChange={(e) => setF({ ...f, url: e.target.value })}
              />
            </label>
            <label className="finance-label">
              As-of date
              <input
                required
                type="date"
                className="finance-input"
                value={f.date}
                onChange={(e) => setF({ ...f, date: e.target.value })}
              />
            </label>
            <Button type="submit">Save draft for review</Button>
          </form>
          {admin.data.drafts.map((d) => (
            <div key={d.id} className="mt-4 rounded-xl border p-4">
              <p className="text-sm whitespace-pre-wrap">{d.body}</p>
              <p className="mt-2 text-xs">
                {d.source} · {d.as_of}
              </p>
              <Button
                className="mt-3"
                onClick={() => {
                  if (
                    window.confirm(
                      "I reviewed this source and confirm it is general information, not a security recommendation. Publish?",
                    )
                  )
                    approve.mutate(d.id);
                }}
              >
                Approve & publish
              </Button>
            </div>
          ))}
          {(draft.isError || approve.isError) && (
            <p role="alert" className="mt-4 text-destructive">
              Unable to publish. Check the source, date, general-information rules and admin access.
            </p>
          )}
        </Panel>
      )}
      {admin.isError && session && (
        <p className="text-xs text-muted-foreground">
          Admin review is locked until this device passes authenticator verification.
        </p>
      )}
    </div>
  );
}
