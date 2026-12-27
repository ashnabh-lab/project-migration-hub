import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { PROFILE_TABLES, TABLE_SCHEMAS, type ProfileTable, type Row } from "./profile-tables";
import { requireVerified } from "./require-verified";

const table = z.enum(PROFILE_TABLES as [ProfileTable, ...ProfileTable[]]);

function fail(error: { message: string } | null): asserts error is null {
  if (error) throw new Error(error.message);
}

function clean(row: Record<string, unknown>): Row {
  const out: Row = { id: String(row["id"]) };
  for (const [key, value] of Object.entries(row)) {
    if (key === "user_id" || key === "created_at" || key === "id") continue;
    // Postgres numerics arrive as numbers or strings; dates and text stay text.
    out[key] = typeof value === "number" || typeof value === "string" ? value : null;
  }
  return out;
}

export const getFamilyProfile = createServerFn({ method: "GET" })
  .middleware([requireVerified])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [profile, ...lists] = await Promise.all([
      supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle(),
      ...PROFILE_TABLES.map((t) => supabase.from(t).select("*").order("created_at").limit(200)),
    ]);
    fail(profile.error);
    const items = {} as Record<ProfileTable, Row[]>;
    PROFILE_TABLES.forEach((t, i) => {
      const res = lists[i];
      if (!res) return;
      fail(res.error);
      items[t] = (res.data as Array<Record<string, unknown>>).map(clean);
    });
    return {
      profile: {
        riskComfort: (profile.data?.risk_comfort ?? null) as "low" | "medium" | "high" | null,
        onboardingStep: profile.data?.onboarding_step ?? 0,
        onboardingDone: profile.data?.onboarding_done ?? false,
      },
      items,
    };
  });

export const getOnboardingStatus = createServerFn({ method: "GET" })
  .middleware([requireVerified])
  .handler(async ({ context }) => {
    const res = await context.supabase
      .from("profiles")
      .select("onboarding_done")
      .eq("user_id", context.userId)
      .maybeSingle();
    fail(res.error);
    return { done: res.data?.onboarding_done ?? false };
  });

export const saveProfile = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) =>
    z
      .object({
        riskComfort: z.enum(["low", "medium", "high"]).optional(),
        onboardingStep: z.number().int().min(0).max(10).optional(),
        onboardingDone: z.boolean().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const res = await context.supabase.from("profiles").upsert(
      {
        user_id: context.userId,
        updated_at: new Date().toISOString(),
        ...(data.riskComfort !== undefined ? { risk_comfort: data.riskComfort } : {}),
        ...(data.onboardingStep !== undefined ? { onboarding_step: data.onboardingStep } : {}),
        ...(data.onboardingDone !== undefined ? { onboarding_done: data.onboardingDone } : {}),
      },
      { onConflict: "user_id" },
    );
    fail(res.error);
    return { ok: true };
  });

export const saveItem = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) =>
    z
      .object({
        table,
        id: z.string().uuid().nullable(),
        values: z.record(z.string(), z.unknown()),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const values = TABLE_SCHEMAS[data.table].parse(data.values);
    // The table name comes from the fixed list above; the fields from its schema.
    const from = context.supabase.from(data.table) as unknown as {
      insert: (v: object) => PromiseLike<{ error: { message: string } | null }>;
      update: (v: object) => {
        eq: (c: string, v: string) => PromiseLike<{ error: { message: string } | null }>;
      };
    };
    const res = data.id ? await from.update(values).eq("id", data.id) : await from.insert(values);
    fail(res.error);
    return { ok: true };
  });

export const deleteItem = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => z.object({ table, id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    fail((await context.supabase.from(data.table).delete().eq("id", data.id)).error);
    return { ok: true };
  });
