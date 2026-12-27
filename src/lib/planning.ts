import { z } from "zod";
import { addMonths, monthStart } from "./format";
import { parseCsv } from "./csv";

export const DATA_TYPES = [
  "transactions",
  "goals",
  "bills",
  "portfolio",
  "family",
  "notifications",
] as const;
export type DataType = (typeof DATA_TYPES)[number];
export const PURPOSES: Record<DataType, string> = {
  transactions: "Record income and spending, calculate savings rates and compare your own trends.",
  goals: "Plan savings goals, emergency funds and monthly challenges using your assumptions.",
  bills: "Store bills, loan instalments, premiums, school fees and deposit maturity dates.",
  portfolio: "Calculate your manually recorded portfolio value, asset mix and allocation drift.",
  family: "Store family, income, bank, loan and insurance details you choose to enter.",
  notifications:
    "Use your email and this browser’s notification token for due-date reminders only.",
};
export const isoDate = z
  .string()
  .refine(
    (s) =>
      /^\d{4}-\d{2}-\d{2}$/.test(s) &&
      !Number.isNaN(Date.parse(s)) &&
      new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s,
    "Enter a valid date",
  );
export const ASSETS = ["stocks", "mutual_funds", "gold_etf", "fd", "other"] as const;
export type Asset = (typeof ASSETS)[number];
export const ASSET_LABELS: Record<Asset, string> = {
  stocks: "Stocks",
  mutual_funds: "Mutual funds",
  gold_etf: "Gold ETFs",
  fd: "Fixed deposits",
  other: "Other assets",
};
export const goalSchema = z.object({
  name: z.string().trim().min(1).max(80),
  target: z.number().positive().max(1e12),
  saved: z.number().min(0).max(1e12),
  targetDate: isoDate,
  annualReturn: z.number().min(0).max(30),
  plannedMonthly: z.number().min(0).max(1e12),
});
export const holdingSchema = z.object({
  name: z.string().trim().min(1).max(80),
  assetType: z.enum(ASSETS),
  units: z.number().positive().max(1e10),
  invested: z.number().min(0).max(1e12),
  price: z.number().min(0).max(1e12),
  priceDate: isoDate,
  priceSource: z.enum(["sample", "manual"]),
});
export const billSchema = z.object({
  name: z.string().trim().min(1).max(80),
  amount: z.number().positive().max(1e12),
  dueDate: isoDate,
  billType: z.enum(["utility", "emi", "insurance", "school", "fd"]),
  repeatsMonthly: z.boolean(),
  remindersEnabled: z.boolean(),
});
export function monthsUntil(today: string, target: string) {
  if (target <= today) return 0;
  const a = new Date(`${today}T00:00:00Z`),
    b = new Date(`${target}T00:00:00Z`);
  let months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
  if (addMonths(today, months) < target) months++;
  return Math.max(1, months);
}
/** End-of-month contributions; annual assumption is an effective annual return. */
export function monthlySaving(target: number, saved: number, months: number, annualReturn: number) {
  if (months <= 0) return { required: Math.max(0, target - saved), dueNow: true };
  const r = Math.pow(1 + annualReturn / 100, 1 / 12) - 1;
  const growth = Math.pow(1 + r, months);
  const gap = Math.max(0, target - saved * growth);
  return { required: r === 0 ? gap / months : (gap * r) / (growth - 1), dueNow: false };
}
export function emergencyTarget(averageExpenses: number, months: number) {
  return Math.max(0, averageExpenses) * months;
}
export function allocationDrift(current: Record<string, number>, target: Record<string, number>) {
  return ASSETS.map((asset) => ({
    asset,
    current: current[asset] ?? 0,
    target: target[asset] ?? 0,
    delta: (current[asset] ?? 0) - (target[asset] ?? 0),
  })).filter((a) => Math.abs(a.delta) > 5 + 1e-9);
}
export function reminderOffset(
  today: string,
  dueDate: string,
  paid: boolean,
  enabled: boolean,
): 7 | 1 | 0 | null {
  if (paid || !enabled) return null;
  const days = Math.round(
    (Date.parse(`${dueDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000,
  );
  return days === 7 || days === 1 || days === 0 ? days : null;
}
export function challengeStreak(
  challenges: Array<{ month: string; target: number }>,
  net: Record<string, number>,
  today: string,
) {
  let month = monthStart(today),
    streak = 0;
  const current = challenges.find((c) => c.month === month);
  if (!current || (net[month] ?? 0) < current.target) month = addMonths(month, -1);
  for (let i = 0; i < 120; i++) {
    const c = challenges.find((c) => c.month === month);
    if (!c || (net[month] ?? 0) < c.target) break;
    streak++;
    month = addMonths(month, -1);
  }
  return streak;
}
export function marketChange(points: Array<{ observed_on: string; value: number }>, years: number) {
  const sorted = [...points].sort((a, b) => a.observed_on.localeCompare(b.observed_on));
  const end = sorted.at(-1);
  if (!end) return null;
  const cutoff = addMonths(end.observed_on, -years * 12);
  const start = sorted.filter((p) => p.observed_on <= cutoff).at(-1);
  if (!start || start.value <= 0) return null;
  return {
    percent: (end.value / start.value - 1) * 100,
    start: start.observed_on,
    end: end.observed_on,
  };
}
export function parseHoldings(text: string) {
  const rows = parseCsv(text),
    header = rows.shift()?.map((x) => x.toLowerCase());
  if (!header) throw new Error("CSV is empty.");
  const required = [
    "name",
    "asset_type",
    "units",
    "invested",
    "price",
    "price_date",
    "price_source",
  ];
  if (required.some((k) => !header.includes(k)))
    throw new Error(`CSV needs: ${required.join(", ")}`);
  if (rows.length > 200) throw new Error("Import up to 200 holdings at a time.");
  return rows.map((r, i) => {
    const get = (k: string) => r[header.indexOf(k)] ?? "";
    const result = holdingSchema.safeParse({
      name: get("name"),
      assetType: get("asset_type"),
      units: Number(get("units")),
      invested: Number(get("invested")),
      price: Number(get("price")),
      priceDate: get("price_date"),
      priceSource: get("price_source"),
    });
    if (!result.success)
      throw new Error(
        `Check row ${i + 2}: ${result.error.issues[0]?.message ?? "Invalid holding"}`,
      );
    return result.data;
  });
}
export function allowedCommentary(body: string) {
  return !/\b(buy|sell|hold|recommend|ticker|stock pick|fund pick|etf pick)\b/i.test(body);
}
