import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { applyRecurring } from "./finance.server";
import {
  addDays,
  addMonths,
  dayOfMonth,
  monthStart,
  nextDayOfMonth,
  nextMonthlyDue,
  resumeDate,
} from "./format";
import { requireVerified } from "./require-verified";
import type { MonthRow } from "./trends";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const money = z.number().positive().max(1e12);
const kind = z.enum(["income", "expense"]);
const frequency = z.enum(["weekly", "monthly", "yearly"]);

function fail(error: { message: string } | null): asserts error is null {
  if (error) throw new Error(error.message);
}

function toRows(
  data: Array<{ month: string; kind: string; category: string; total: number; entries: number }>,
): MonthRow[] {
  return data.map((r) => ({
    month: r.month,
    kind: r.kind === "income" ? "income" : "expense",
    category: r.category,
    total: Number(r.total),
    entries: Number(r.entries),
  }));
}

export type Upcoming = {
  id: string;
  type: "bill" | "emi" | "insurance";
  name: string;
  amount: number | null;
  dueDate: string;
};

export const getHome = createServerFn({ method: "GET" })
  .middleware([requireVerified])
  .validator((d) => z.object({ today: date }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    await applyRecurring(supabase, data.today);
    const horizon = addDays(data.today, 30);
    const [totals, bills, loans, policies, goals, savings, incomes] = await Promise.all([
      supabase.rpc("monthly_totals", { from_date: monthStart(data.today) }),
      supabase
        .from("bills")
        .select("*")
        .eq("paid", false)
        .lte("due_date", horizon)
        .order("due_date")
        .limit(10),
      supabase.from("loans").select("id, name, emi_amount, emi_day").not("emi_day", "is", null),
      supabase
        .from("insurance_policies")
        .select("id, provider, premium, renewal_date")
        .gte("renewal_date", data.today)
        .lte("renewal_date", horizon),
      supabase.from("goals").select("*").order("created_at").limit(4),
      supabase.from("savings_accounts").select("balance"),
      supabase.from("income_sources").select("amount, frequency, kind"),
    ]);
    fail(totals.error);
    fail(bills.error);
    fail(loans.error);
    fail(policies.error);
    fail(goals.error);
    fail(savings.error);
    fail(incomes.error);

    let income = 0;
    let spend = 0;
    for (const r of totals.data) {
      if (r.kind === "income") income += Number(r.total);
      else spend += Number(r.total);
    }
    const upcoming: Upcoming[] = [
      ...bills.data.map((b) => ({
        id: b.id,
        type: "bill" as const,
        name: b.name,
        amount: Number(b.amount),
        dueDate: b.due_date,
      })),
      ...loans.data.map((l) => ({
        id: l.id,
        type: "emi" as const,
        name: l.name,
        amount: l.emi_amount === null ? null : Number(l.emi_amount),
        dueDate: nextDayOfMonth(data.today, l.emi_day ?? 1),
      })),
      ...policies.data.map((p) => ({
        id: p.id,
        type: "insurance" as const,
        name: p.provider,
        amount: p.premium === null ? null : Number(p.premium),
        dueDate: p.renewal_date ?? data.today,
      })),
    ]
      .filter((u) => u.dueDate <= horizon)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 6);

    const expectedMonthlyIncome = incomes.data.reduce((sum, s) => {
      if (s.kind !== "regular") return sum;
      return (
        sum +
        (s.frequency === "yearly"
          ? Number(s.amount) / 12
          : s.frequency === "monthly"
            ? Number(s.amount)
            : 0)
      );
    }, 0);

    return {
      income,
      spend,
      upcoming,
      goals: goals.data.map((g) => ({
        id: g.id,
        name: g.name,
        target: Number(g.target_amount),
        saved: Number(g.saved_amount),
        targetDate: g.target_date,
      })),
      savingsTotal: savings.data.reduce((s, a) => s + Number(a.balance), 0),
      expectedMonthlyIncome,
    };
  });

export const listEntries = createServerFn({ method: "GET" })
  .middleware([requireVerified])
  .validator((d) => z.object({ month: date, today: date }).parse(d))
  .handler(async ({ data, context }) => {
    await applyRecurring(context.supabase, data.today);
    const res = await context.supabase
      .from("transactions")
      .select("id, kind, amount, category, note, occurred_on, payment_mode, source")
      .gte("occurred_on", data.month)
      .lt("occurred_on", addMonths(data.month, 1))
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(300);
    fail(res.error);
    const { decryptField } = await import("./private-fields.server");
    return Promise.all(
      res.data.map(async (t) => ({
        ...t,
        note: await decryptField(t.note, context.userId),
        amount: Number(t.amount),
      })),
    );
  });

const entryInput = z.object({
  kind,
  amount: money,
  category: z.string().min(1).max(40),
  date,
  paymentMode: z.string().min(1).max(20),
  note: z.string().max(200).nullable(),
  repeat: frequency.nullable(),
});

export const addEntry = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => z.object({ entry: entryInput, today: date }).parse(d))
  .handler(async ({ data, context }) => {
    const { encryptField } = await import("./private-fields.server");
    const e = {
      ...data.entry,
      note: data.entry.note ? await encryptField(data.entry.note, context.userId) : null,
    };
    if (e.repeat) {
      const res = await context.supabase.from("recurring_entries").insert({
        kind: e.kind,
        amount: e.amount,
        category: e.category,
        payment_mode: e.paymentMode,
        note: e.note,
        frequency: e.repeat,
        next_date: e.date,
        due_day: dayOfMonth(e.date),
      });
      fail(res.error);
      await applyRecurring(context.supabase, data.today);
    } else {
      const res = await context.supabase.from("transactions").insert({
        kind: e.kind,
        amount: e.amount,
        category: e.category,
        payment_mode: e.paymentMode,
        note: e.note,
        occurred_on: e.date,
      });
      fail(res.error);
    }
    return { ok: true };
  });

export const updateEntry = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) =>
    z.object({ id: z.string().uuid(), entry: entryInput.omit({ repeat: true }) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { encryptField } = await import("./private-fields.server");
    const e = {
      ...data.entry,
      note: data.entry.note ? await encryptField(data.entry.note, context.userId) : null,
    };
    const res = await context.supabase
      .from("transactions")
      .update({
        kind: e.kind,
        amount: e.amount,
        category: e.category,
        payment_mode: e.paymentMode,
        note: e.note,
        occurred_on: e.date,
      })
      .eq("id", data.id);
    fail(res.error);
    return { ok: true };
  });

const idInput = (d: unknown) => z.object({ id: z.string().uuid() }).parse(d);

export const deleteEntry = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator(idInput)
  .handler(async ({ data, context }) => {
    fail((await context.supabase.from("transactions").delete().eq("id", data.id)).error);
    return { ok: true };
  });

export const listRecurring = createServerFn({ method: "GET" })
  .middleware([requireVerified])
  .handler(async ({ context }) => {
    const res = await context.supabase
      .from("recurring_entries")
      .select("*")
      .order("next_date")
      .limit(100);
    fail(res.error);
    return res.data.map((r) => ({ ...r, amount: Number(r.amount) }));
  });

export const setRecurringActive = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => z.object({ id: z.string().uuid(), active: z.boolean(), today: date }).parse(d))
  .handler(async ({ data, context }) => {
    let change: { active: boolean; next_date?: string } = { active: data.active };
    if (data.active) {
      const found = await context.supabase
        .from("recurring_entries")
        .select("next_date, due_day, frequency")
        .eq("id", data.id)
        .single();
      fail(found.error);
      change = { active: true, next_date: resumeDate(data.today, found.data) };
    }
    const res = await context.supabase.from("recurring_entries").update(change).eq("id", data.id);
    fail(res.error);
    return { ok: true };
  });

export const deleteRecurring = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator(idInput)
  .handler(async ({ data, context }) => {
    fail((await context.supabase.from("recurring_entries").delete().eq("id", data.id)).error);
    return { ok: true };
  });

export const listBills = createServerFn({ method: "GET" })
  .middleware([requireVerified])
  .handler(async ({ context }) => {
    const res = await context.supabase
      .from("bills")
      .select("*")
      .eq("paid", false)
      .order("due_date")
      .limit(100);
    fail(res.error);
    return res.data.map((b) => ({ ...b, amount: Number(b.amount) }));
  });

export const addBill = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) =>
    z
      .object({
        name: z.string().min(1).max(60),
        amount: money,
        dueDate: date,
        repeatsMonthly: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const res = await context.supabase.from("bills").insert({
      name: data.name,
      amount: data.amount,
      due_date: data.dueDate,
      due_day: dayOfMonth(data.dueDate),
      repeats_monthly: data.repeatsMonthly,
    });
    fail(res.error);
    return { ok: true };
  });

export const markBillPaid = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) =>
    z.object({ id: z.string().uuid(), today: date, addExpense: z.boolean() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const found = await context.supabase.from("bills").select("*").eq("id", data.id).maybeSingle();
    fail(found.error);
    const bill = found.data;
    if (!bill) throw new Error("Bill not found");
    const res = await context.supabase
      .from("bills")
      .update(bill.repeats_monthly ? nextMonthlyDue(bill.due_date, bill.due_day) : { paid: true })
      .eq("id", bill.id)
      .eq("paid", false)
      .eq("due_date", bill.due_date)
      .select("id");
    fail(res.error);
    if (data.addExpense && res.data.length > 0) {
      const ins = await context.supabase.from("transactions").insert({
        kind: "expense",
        amount: bill.amount,
        category: "bills",
        note: bill.name,
        occurred_on: data.today,
      });
      fail(ins.error);
    }
    return { ok: true };
  });

export const deleteBill = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator(idInput)
  .handler(async ({ data, context }) => {
    fail((await context.supabase.from("bills").delete().eq("id", data.id)).error);
    return { ok: true };
  });

export const addToGoal = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => z.object({ id: z.string().uuid(), amount: money }).parse(d))
  .handler(async ({ data, context }) => {
    const res = await context.supabase.rpc("contribute_goal", {
      _id: data.id,
      _amount: data.amount,
    });
    fail(res.error);
    return { ok: true };
  });

const importRow = z.object({
  date,
  amount: money,
  kind,
  category: z.string().min(1).max(40),
  description: z.string().max(200),
});

/** Which statement rows match an entry the user already has (same date, type and amount). */
export const findDuplicates = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => z.object({ from: date, to: date }).parse(d))
  .handler(async ({ data, context }) => {
    const res = await context.supabase
      .from("transactions")
      .select("occurred_on, kind, amount")
      .gte("occurred_on", data.from)
      .lte("occurred_on", data.to)
      .order("id")
      .limit(1000);
    fail(res.error);
    return res.data.map((t) => ({ date: t.occurred_on, kind: t.kind, amount: Number(t.amount) }));
  });

export const importEntries = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => z.object({ rows: z.array(importRow).min(1).max(500) }).parse(d))
  .handler(async ({ data, context }) => {
    const { encryptField } = await import("./private-fields.server");
    const res = await context.supabase.from("transactions").insert(
      await Promise.all(
        data.rows.map(async (r) => ({
          kind: r.kind,
          amount: r.amount,
          category: r.category,
          note: r.description ? await encryptField(r.description, context.userId) : null,
          occurred_on: r.date,
          payment_mode: "bank",
          source: "import",
        })),
      ),
    );
    fail(res.error);
    return { added: data.rows.length };
  });

export const getTrends = createServerFn({ method: "GET" })
  .middleware([requireVerified])
  .validator((d) => z.object({ today: date }).parse(d))
  .handler(async ({ data, context }) => {
    const current = monthStart(data.today);
    const from = `${Number(current.slice(0, 4)) - 2}-01-01`;
    const [totals, entries] = await Promise.all([
      context.supabase.rpc("monthly_totals", { from_date: from }),
      context.supabase
        .from("transactions")
        .select("id, amount, category, occurred_on, note")
        .eq("kind", "expense")
        .gte("occurred_on", current)
        .order("amount", { ascending: false })
        .order("id")
        .limit(200),
    ]);
    fail(totals.error);
    fail(entries.error);
    return {
      current,
      rows: toRows(totals.data),
      entries: entries.data.map((e) => ({ ...e, amount: Number(e.amount) })),
    };
  });
