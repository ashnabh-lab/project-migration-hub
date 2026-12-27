import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireVerified } from "./require-verified";
import { EXPORT_TABLES, type ExportTable } from "./data-export";

/** Columns that are not the user's to read back (keys, code hashes, device tokens) are left out. */
const EXPORT_COLUMNS: Partial<Record<ExportTable, string>> = {
  app_sessions: "id, user_agent, created_at, last_seen_at, mfa_verified_at, revoked_at",
  mfa_factors: "kind, confirmed_at, created_at",
  mfa_recovery_codes: "id, created_at, used_at",
  push_devices: "id, created_at",
  account_cleanup_registry: "user_id, registered_at, checked_at",
};
/** Tables without an `id` column are paged by the column that is unique for one user. */
const EXPORT_ORDER: Partial<Record<ExportTable, string>> = {
  profiles: "user_id",
  account_cleanup_registry: "user_id",
  practice_workspaces: "user_id",
  planning_settings: "user_id",
  mfa_factors: "user_id",
  data_consents: "data_type",
};
const ENCRYPTED = ["name", "note", "name_enc", "bank_name", "lender", "provider", "last4"];

export const exportMyDataPage = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) =>
    z
      .object({
        table: z.enum(EXPORT_TABLES),
        offset: z.number().int().min(0),
        cutoff: z.iso.datetime({ offset: true }).optional(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { decryptField, logAccess } = await import("./private-fields.server");
    if (data.offset === 0) await logAccess(context.userId, "export", data.table);

    // Every export request adds to the access log, so its pages stop at the newest entry that
    // existed when the first page was read. The time comes from the database, not the browser.
    let cutoff = data.cutoff;
    if (data.table === "data_access_events" && !cutoff) {
      const latest = await supabaseAdmin
        .from("data_access_events")
        .select("created_at")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(1);
      if (latest.error) throw new Error("Your export could not be completed.");
      cutoff = latest.data?.[0]?.created_at;
    }

    let query = supabaseAdmin
      .from(data.table)
      .select((EXPORT_COLUMNS[data.table] ?? "*") as "*")
      .eq("user_id", context.userId);
    if (data.table === "data_access_events" && cutoff) query = query.lte("created_at", cutoff);
    const result = await query
      .order(EXPORT_ORDER[data.table] ?? "id")
      .range(data.offset, data.offset + 499);
    if (result.error) throw new Error("Your export could not be completed.");
    const rows: Record<string, unknown>[] = [];
    for (const original of result.data ?? []) {
      const row: Record<string, unknown> = { ...(original as Record<string, unknown>) };
      for (const field of ENCRYPTED)
        if (typeof row[field] === "string")
          row[field] = await decryptField(row[field] as string, context.userId);
      if ("name_enc" in row) {
        row["name"] = row["name_enc"];
        delete row["name_enc"];
      }
      rows.push(row);
    }
    return { json: JSON.stringify(rows), count: rows.length, cutoff: cutoff ?? null };
  });
export const eraseMyAppData = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => z.object({ confirmation: z.literal("DELETE MY DATA") }).parse(d))
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { logAccess } = await import("./private-fields.server");
    await logAccess(context.userId, "request deletion", "all app data");
    const result = await supabaseAdmin.rpc("erase_app_data", { _user_id: context.userId });
    if (result.error) throw new Error("Your data could not be deleted. Please try again.");
    return { ok: true };
  });
