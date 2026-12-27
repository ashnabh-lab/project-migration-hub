import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireVerified } from "./require-verified";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  ASSETS,
  DATA_TYPES,
  PURPOSES,
  billSchema,
  goalSchema,
  holdingSchema,
  isoDate,
  allowedCommentary,
} from "./planning";
import { dayOfMonth, monthStart, nextMonthlyDue } from "./format";

function checked(error: { message: string } | null) {
  if (error) throw new Error("Unable to save or read your data. Please try again.");
}
export const readConsent = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { logAccess } = await import("./private-fields.server");
    const [current, history, access] = await Promise.all([
      context.supabase.from("data_consents").select("*"),
      context.supabase
        .from("consent_events")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id")
        .limit(50),
      context.supabase
        .from("data_access_events")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id")
        .limit(30),
    ]);
    checked(current.error);
    checked(history.error);
    checked(access.error);
    await logAccess(context.userId, "read", "privacy");
    return { current: current.data ?? [], history: history.data ?? [], access: access.data ?? [] };
  });
export const changeConsent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ type: z.enum(DATA_TYPES), granted: z.boolean() }).parse(d))
  .handler(async ({ context, data }) => {
    const { logAccess } = await import("./private-fields.server");
    const res = await context.supabase.rpc("set_data_consent", {
      _type: data.type,
      _granted: data.granted,
      _purpose: PURPOSES[data.type],
    });
    checked(res.error);
    await logAccess(context.userId, data.granted ? "grant consent" : "withdraw consent", data.type);
    return { ok: true };
  });
export const getPlanningData = createServerFn({ method: "GET" })
  .middleware([requireVerified])
  .handler(async ({ context }) => {
    const { logAccess, decryptField } = await import("./private-fields.server");
    const cons = await context.supabase.from("data_consents").select("data_type,granted");
    checked(cons.error);
    const allowed = (t: string) => cons.data?.some((c) => c.data_type === t && c.granted) ?? false;
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const totals: {
      data: Array<{
        month: string;
        kind: string;
        category: string;
        total: number;
        entries: number;
      }>;
      error: null;
    } = { data: [], error: null };
    if (allowed("transactions")) {
      let offset = 0;
      for (;;) {
        const page = await context.supabase
          .rpc("monthly_totals", { from_date: "1900-01-01" })
          .order("month")
          .order("kind")
          .order("category")
          .range(offset, offset + 199);
        checked(page.error);
        if (!page.data?.length) break;
        totals.data.push(...page.data);
        offset += page.data.length;
      }
    }
    const goals = allowed("goals")
      ? await context.supabase.from("goals").select("*").order("created_at").order("id").limit(100)
      : { data: [], error: null };
    checked(goals.error);
    const bills = allowed("bills")
      ? await context.supabase.from("bills").select("*").order("due_date").order("id").limit(200)
      : { data: [], error: null };
    checked(bills.error);
    const holdings = allowed("portfolio")
      ? await context.supabase
          .from("portfolio_holdings")
          .select("*", { count: "exact" })
          .order("created_at")
          .order("id")
          .limit(200)
      : { data: [], error: null, count: 0 };
    checked(holdings.error);
    if ((holdings.count ?? 0) > 200)
      throw new Error(
        "Portfolio exceeds 200 holdings. Export your records to review all holdings.",
      );
    const challenges = allowed("goals")
      ? await context.supabase
          .from("saving_challenges")
          .select("*")
          .order("month", { ascending: false })
          .limit(120)
      : { data: [], error: null };
    checked(challenges.error);
    const settings = allowed("goals")
      ? await context.supabase.from("planning_settings").select("*").maybeSingle()
      : { data: null, error: null };
    checked(settings.error);
    await logAccess(context.userId, "read", "financial dashboard");
    return {
      today,
      consents: cons.data ?? [],
      totals: (totals.data ?? []).map((r) => ({
        ...r,
        total: Number(r.total),
        entries: Number(r.entries),
      })),
      goals: await Promise.all(
        (goals.data ?? []).map(async (g) => ({
          ...g,
          name: (await decryptField(g.name, context.userId)) ?? "Goal",
        })),
      ),
      bills: await Promise.all(
        (bills.data ?? []).map(async (b) => ({
          ...b,
          name: (await decryptField(b.name, context.userId)) ?? "Bill",
        })),
      ),
      holdings: await Promise.all(
        (holdings.data ?? []).map(async (h) => ({
          ...h,
          name: (await decryptField(h.name_enc, context.userId)) ?? "Asset",
          name_enc: undefined,
        })),
      ),
      challenges: challenges.data ?? [],
      settings: settings.data,
    };
  });
export const saveGoal = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => z.object({ id: z.string().uuid().nullable(), goal: goalSchema }).parse(d))
  .handler(async ({ context, data }) => {
    const { encryptField, logAccess } = await import("./private-fields.server");
    const g = data.goal;
    const row = {
      name: await encryptField(g.name, context.userId),
      target_amount: g.target,
      saved_amount: g.saved,
      target_date: g.targetDate,
      assumed_return: g.annualReturn,
      planned_monthly: g.plannedMonthly,
    };
    await logAccess(context.userId, "write", "goals");
    const res = data.id
      ? await context.supabase.from("goals").update(row).eq("id", data.id).select("id").single()
      : await context.supabase.from("goals").insert(row).select("id").single();
    checked(res.error);
    return { ok: true };
  });
export const saveHolding = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => z.object({ rows: z.array(holdingSchema).min(1).max(200) }).parse(d))
  .handler(async ({ context, data }) => {
    const { encryptField, logAccess } = await import("./private-fields.server");
    const rows = [];
    for (const h of data.rows)
      rows.push({
        name_enc: await encryptField(h.name, context.userId),
        asset_type: h.assetType,
        units: h.units,
        invested: h.invested,
        price: h.price,
        price_date: h.priceDate,
        price_source: h.priceSource,
      });
    await logAccess(context.userId, "write", "portfolio");
    checked((await context.supabase.from("portfolio_holdings").insert(rows)).error);
    return { added: rows.length };
  });
export const saveBill = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => billSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { encryptField, logAccess } = await import("./private-fields.server");
    await logAccess(context.userId, "write", "bills");
    checked(
      (
        await context.supabase.from("bills").insert({
          name: await encryptField(data.name, context.userId),
          amount: data.amount,
          due_date: data.dueDate,
          due_day: dayOfMonth(data.dueDate),
          bill_type: data.billType,
          repeats_monthly: data.repeatsMonthly,
          reminders_enabled: data.remindersEnabled,
        })
      ).error,
    );
    return { ok: true };
  });
export const updateBillState = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) =>
    z
      .object({
        id: z.string().uuid(),
        paid: z.boolean().optional(),
        reminders: z.boolean().optional(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { logAccess } = await import("./private-fields.server");
    await logAccess(context.userId, "write", "bills");
    const res = await context.supabase
      .from("bills")
      .update({
        ...(data.paid !== undefined ? { paid: data.paid } : {}),
        ...(data.reminders !== undefined ? { reminders_enabled: data.reminders } : {}),
      })
      .eq("id", data.id)
      .select("id")
      .single();
    checked(res.error);
    return { ok: true };
  });
export const nextBill = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const found = await context.supabase.from("bills").select("*").eq("id", data.id).single();
    checked(found.error);
    if (!found.data?.paid || !found.data.repeats_monthly)
      throw new Error("Mark this repeating bill paid first.");
    checked(
      (
        await context.supabase
          .from("bills")
          .update({ paid: false, ...nextMonthlyDue(found.data.due_date, found.data.due_day) })
          .eq("id", data.id)
          .eq("due_date", found.data.due_date)
      ).error,
    );
    return { ok: true };
  });
export const saveChallenge = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => z.object({ month: isoDate, target: z.number().positive().max(1e12) }).parse(d))
  .handler(async ({ context, data }) => {
    const { logAccess } = await import("./private-fields.server");
    await logAccess(context.userId, "write", "goals");
    checked(
      (
        await context.supabase
          .from("saving_challenges")
          .upsert(
            { user_id: context.userId, month: monthStart(data.month), target: data.target },
            { onConflict: "user_id,month" },
          )
      ).error,
    );
    return { ok: true };
  });
export const savePlanningSettings = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) =>
    z
      .object({
        emergencyMonths: z.number().int().min(1).max(24),
        mix: z.record(z.enum(ASSETS), z.number().min(0).max(100)),
      })
      .refine(
        (x) => Object.values(x.mix).reduce((a, b) => a + b, 0) === 100,
        "Target mix must total 100%.",
      )
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { logAccess } = await import("./private-fields.server");
    await logAccess(context.userId, "write", "goals");
    checked(
      (
        await context.supabase.from("planning_settings").upsert(
          {
            user_id: context.userId,
            emergency_months: data.emergencyMonths,
            target_mix: data.mix,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" },
        )
      ).error,
    );
    return { ok: true };
  });
export const removePlanningItem = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) =>
    z
      .object({ table: z.enum(["goals", "bills", "portfolio_holdings"]), id: z.string().uuid() })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { logAccess } = await import("./private-fields.server");
    await logAccess(context.userId, "delete", data.table);
    checked((await context.supabase.from(data.table).delete().eq("id", data.id)).error);
    return { ok: true };
  });
export const readMarket = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const p = await supabaseAdmin
    .from("market_observations")
    .select("*")
    .order("observed_on")
    .order("id")
    .limit(1000);
  checked(p.error);
  const c = await supabaseAdmin
    .from("market_commentary")
    .select("id,topic,body,source,source_url,as_of,approved_at")
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(20);
  checked(c.error);
  return { points: p.data ?? [], commentary: c.data ?? [] };
});
export const readAdminMarket = createServerFn({ method: "GET" })
  .middleware([requireVerified])
  .handler(async ({ context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    checked(role.error);
    if (!role.data) return { admin: false, drafts: [] };
    const res = await context.supabase
      .from("market_commentary")
      .select("*")
      .eq("status", "draft")
      .order("created_at")
      .order("id")
      .limit(50);
    checked(res.error);
    return { admin: true, drafts: res.data ?? [] };
  });
const commentarySchema = z.object({
  topic: z.enum(["inflation", "interest_rates", "global_events"]),
  body: z
    .string()
    .trim()
    .min(20)
    .max(1500)
    .refine(allowedCommentary, "Do not include buy, sell or hold recommendations."),
  source: z.string().trim().min(1).max(120),
  sourceUrl: z.url().refine((s) => s.startsWith("https://"), "Use an HTTPS source."),
  asOf: isoDate,
});
export const saveMarketDraft = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => commentarySchema.parse(d))
  .handler(async ({ context, data }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data) throw new Error("Admin approval required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    checked(
      (
        await supabaseAdmin.from("market_commentary").insert({
          topic: data.topic,
          body: data.body,
          source: data.source,
          source_url: data.sourceUrl,
          as_of: data.asOf,
          created_by: context.userId,
        })
      ).error,
    );
    return { ok: true };
  });
export const approveMarketDraft = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error || !role.data) throw new Error("Admin approval required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const found = await supabaseAdmin
      .from("market_commentary")
      .select("*")
      .eq("id", data.id)
      .eq("status", "draft")
      .single();
    checked(found.error);
    if (!found.data || !allowedCommentary(found.data.body))
      throw new Error("Review general-information rules first");
    checked(
      (
        await supabaseAdmin
          .from("market_commentary")
          .update({
            status: "approved",
            approved_by: context.userId,
            approved_at: new Date().toISOString(),
          })
          .eq("id", data.id)
          .eq("status", "draft")
      ).error,
    );
    return { ok: true };
  });
