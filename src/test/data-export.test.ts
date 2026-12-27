import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;

const { tables } = vi.hoisted(() => ({ tables: {} as Record<string, Row[]> }));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const chain = {
      middleware: () => chain,
      validator: () => chain,
      handler: (handler: unknown) => handler,
    };
    return chain;
  },
}));
vi.mock("@/lib/require-verified", () => ({ requireVerified: {} }));
vi.mock("@/lib/private-fields.server", () => ({
  logAccess: async () => addLogRow(),
  decryptField: async (value: string) => value.replace("enc:", ""),
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from(table: string) {
      let rows = [...(tables[table] ?? [])];
      let columns = "*";
      const pick = (row: Row) =>
        columns === "*"
          ? row
          : Object.fromEntries(columns.split(", ").map((column) => [column, row[column]]));
      const query = {
        select: (list: string) => ((columns = list), query),
        eq: (column: string, value: unknown) => (
          (rows = rows.filter((r) => r[column] === value)),
          query
        ),
        lte: (column: string, value: string) => (
          (rows = rows.filter((r) => String(r[column]) <= value)),
          query
        ),
        order: (column: string, options?: { ascending: boolean }) => {
          rows.sort((a, b) => String(a[column]).localeCompare(String(b[column])));
          if (options && !options.ascending) rows.reverse();
          return query;
        },
        limit: async (count: number) => ({ data: rows.slice(0, count).map(pick), error: null }),
        range: async (from: number, to: number) => ({
          data: rows.slice(from, to + 1).map(pick),
          error: null,
        }),
      };
      return query;
    },
  },
}));

import { collectExport, EXPORT_TABLES, type ExportPage } from "@/lib/data-export";
import { exportMyDataPage } from "@/lib/privacy.functions";

let logged = 0;
function addLogRow() {
  logged += 1;
  (tables["data_access_events"] ??= []).push({
    id: `log-${String(logged).padStart(5, "0")}`,
    user_id: "me",
    created_at: new Date(Date.UTC(2026, 0, 1, 0, 0, logged)).toISOString(),
  });
}

const fetchPage = exportMyDataPage as unknown as (args: unknown) => Promise<ExportPage>;

describe("downloading my data", () => {
  it("finishes with all my records, readable and without secrets, while the log keeps growing", async () => {
    for (let i = 0; i < 600; i++) addLogRow();
    tables["goals"] = [
      { id: "g1", user_id: "me", name: "enc:Holiday" },
      { id: "g2", user_id: "someone-else", name: "enc:Not mine" },
    ];
    tables["app_sessions"] = [{ id: "s1", user_id: "me", session_key: "secret-key" }];

    let requests = 0;
    const data = await collectExport(async (request) => {
      if (++requests > 200) throw new Error("The download never finished");
      addLogRow(); // the server records every verified request
      return fetchPage({ data: request, context: { userId: "me" } });
    });

    expect(data.goals).toEqual([{ id: "g1", user_id: "me", name: "Holiday" }]);
    expect(JSON.stringify(data)).not.toContain("secret-key");
    const ids = (data.data_access_events as Row[]).map((row) => row["id"]);
    expect(new Set(ids).size).toBe(ids.length);
    for (let i = 1; i <= 600; i++) expect(ids).toContain(`log-${String(i).padStart(5, "0")}`);
  });

  it("covers every kind of record that erasing my data removes", () => {
    const folder = path.resolve(__dirname, "../../drizzle/migrations");
    const latest = readdirSync(folder)
      .sort()
      .map((file) =>
        file.endsWith(".sql") ? readFileSync(path.join(folder, file), "utf8") : undefined,
      )
      .filter((sql) => sql?.includes("FUNCTION public.erase_app_data("))
      .at(-1);
    const erased = [...(latest?.matchAll(/'([a-z_]+)'/g) ?? [])].map((match) => match[1]);
    expect(erased.length).toBeGreaterThan(15);
    for (const table of erased.filter(Boolean)) expect(EXPORT_TABLES).toContain(table);
  });
});
