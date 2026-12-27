export type Lang = "en" | "hi";

const grouping = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** ₹1,50,000 — Indian digit grouping, no paise. */
export function formatINR(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}₹${grouping.format(Math.round(Math.abs(amount)))}`;
}

function trim(n: number): string {
  return Number(n.toFixed(2)).toString();
}

/** ₹1.5 lakh / ₹2 crore for big numbers, full amount below 1 lakh. */
export function formatINRShort(amount: number, lang: Lang = "en"): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1e7) return `${sign}₹${trim(abs / 1e7)} ${lang === "hi" ? "करोड़" : "crore"}`;
  if (abs >= 1e5) return `${sign}₹${trim(abs / 1e5)} ${lang === "hi" ? "लाख" : "lakh"}`;
  return formatINR(amount);
}

/** Share of income kept, in whole percent. null when there is no income to compare with. */
export function savingsRate(income: number, spend: number): number | null {
  if (income <= 0) return null;
  return Math.round(((income - spend) / income) * 100);
}

export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function monthStart(iso: string): string {
  return `${iso.slice(0, 7)}-01`;
}

/** Add whole months to a YYYY-MM-DD date, keeping the day where the month allows it. */
export function addMonths(iso: string, months: number): string {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, last));
  return first.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function nextOccurrence(iso: string, frequency: "weekly" | "monthly" | "yearly"): string {
  if (frequency === "weekly") return addDays(iso, 7);
  if (frequency === "yearly") return addMonths(iso, 12);
  return addMonths(iso, 1);
}

/** The next date on or after `today` that falls on `day` of the month. */
export function nextDayOfMonth(today: string, day: number): string {
  const base = `${today.slice(0, 7)}-01`;
  const thisMonth = addMonths(`${today.slice(0, 7)}-${String(Math.min(day, 28)).padStart(2, "0")}`, 0);
  const clamp = (start: string) => {
    const end = addDays(addMonths(start, 1), -1);
    const lastDay = Number(end.slice(8, 10));
    return `${start.slice(0, 7)}-${String(Math.min(day, lastDay)).padStart(2, "0")}`;
  };
  const candidate = clamp(base);
  if (candidate >= today) return candidate;
  void thisMonth;
  return clamp(addMonths(base, 1));
}

export function formatDate(iso: string, lang: Lang = "en"): string {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatMonth(iso: string, lang: Lang = "en", withYear = false): string {
  const [y = 1970, m = 1] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    month: "short",
    ...(withYear ? { year: "2-digit" as const } : {}),
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}
