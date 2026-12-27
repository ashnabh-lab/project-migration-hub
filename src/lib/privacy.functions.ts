import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireVerified } from "./require-verified";

export const EXPORT_TABLES = [
  "transactions",
  "goals",
  "budgets",
  "bills",
  "profiles",
  "income_sources",
  "family_members",
  "savings_accounts",
  "loans",
  "insurance_policies",
  "recurring_entries",
  "portfolio_holdings",
  "saving_challenges",
  "planning_settings",
  "data_consents",
  "consent_events",
  "data_access_events",
] as const;
export const exportMyDataPage = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) =>
    z
      .object({
        table: z.enum(EXPORT_TABLES),
        offset: z.number().int().min(0),
        cutoff: z.iso.datetime(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { decryptField, logAccess } = await import("./private-fields.server");
    if (data.offset === 0) await logAccess(context.userId, "export", data.table);
    let query = supabaseAdmin.from(data.table).select("*").eq("user_id", context.userId);
    if (data.table === "data_access_events") query = query.lte("created_at", data.cutoff);
    const result = await query
      .order(
        data.table === "profiles" || data.table === "planning_settings"
          ? "user_id"
          : data.table === "data_consents"
            ? "data_type"
            : "id",
      )
      .range(data.offset, data.offset + 199);
    if (result.error) throw new Error("Your export could not be completed.");
    const rows: Record<string, unknown>[] = [];
    for (const original of result.data ?? []) {
      const row: Record<string, unknown> = { ...original };
      for (const field of ["name", "note", "name_enc", "bank_name", "lender", "provider", "last4"])
        if (typeof row[field] === "string")
          row[field] = await decryptField(row[field] as string, context.userId);
      rows.push(row);
    }
    return { json: JSON.stringify(rows), count: rows.length };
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
