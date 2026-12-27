import { addMonths, savingsRate } from "./format";

export type MonthRow = {
  month: string; // YYYY-MM-01
  kind: "income" | "expense";
  category: string;
  total: number;
  entries: number;
};

export type MonthPoint = { month: string; income: number; spend: number; rate: number | null };

export function lastMonths(current: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addMonths(current, i - (count - 1)));
}

export function monthSeries(rows: MonthRow[], months: string[]): MonthPoint[] {
  return months.map((month) => {
    let income = 0;
    let spend = 0;
    for (const r of rows) {
      if (r.month !== month) continue;
      if (r.kind === "income") income += r.total;
      else spend += r.total;
    }
    return { month, income, spend, rate: savingsRate(income, spend) };
  });
}

export function yearSeries(rows: MonthRow[]): MonthPoint[] {
  const years = [...new Set(rows.map((r) => r.month.slice(0, 4)))].sort();
  return years.map((year) => {
    let income = 0;
    let spend = 0;
    for (const r of rows) {
      if (!r.month.startsWith(year)) continue;
      if (r.kind === "income") income += r.total;
      else spend += r.total;
    }
    return { month: `${year}-01-01`, income, spend, rate: savingsRate(income, spend) };
  });
}

export type CategoryCompare = {
  category: string;
  current: number;
  average: number;
  /** Percent above (+) or below (-) the 3-month average; null when the average is zero. */
  changePct: number | null;
  rising: boolean;
};

export const RISING_PCT = 20;
export const MIN_DIFFERENCE = 500;

/**
 * Compares this month's spending per category with the user's own average of the three
 * months before it. `enough` is true only when each of those three months has spending entries.
 */
export function compareWithAverage(rows: MonthRow[], current: string) {
  const previous = [addMonths(current, -3), addMonths(current, -2), addMonths(current, -1)];
  const expense = rows.filter((r) => r.kind === "expense");
  const monthsWithData = previous.filter((m) => expense.some((r) => r.month === m)).length;
  const categories = [
    ...new Set(
      expense
        .filter((r) => r.month === current || previous.includes(r.month))
        .map((r) => r.category),
    ),
  ];
  const items: CategoryCompare[] = categories
    .map((category) => {
      const cur = expense
        .filter((r) => r.category === category && r.month === current)
        .reduce((s, r) => s + r.total, 0);
      const avg =
        expense
          .filter((r) => r.category === category && previous.includes(r.month))
          .reduce((s, r) => s + r.total, 0) / 3;
      const changePct = avg > 0 ? Math.round(((cur - avg) / avg) * 100) : null;
      return {
        category,
        current: cur,
        average: avg,
        changePct,
        rising:
          monthsWithData === 3 &&
          changePct !== null &&
          changePct >= RISING_PCT &&
          cur - avg >= MIN_DIFFERENCE,
      };
    })
    .sort((a, b) => b.current - a.current);
  return { enough: monthsWithData === 3, monthsWithData, previous, items };
}

export type Entry = {
  id: string;
  amount: number;
  category: string;
  occurred_on: string;
  note: string | null;
};
export const MIN_ENTRIES_FOR_UNUSUAL = 5;

/**
 * A spend is unusual when it is at least twice the user's usual single spend in that category
 * over the previous three months, and that usual amount rests on at least five entries.
 */
export function unusualSpends(entries: Entry[], rows: MonthRow[], current: string) {
  const previous = [addMonths(current, -3), addMonths(current, -2), addMonths(current, -1)];
  const out: Array<Entry & { usual: number; basedOn: number }> = [];
  for (const e of entries) {
    const past = rows.filter(
      (r) => r.kind === "expense" && r.category === e.category && previous.includes(r.month),
    );
    const count = past.reduce((s, r) => s + r.entries, 0);
    if (count < MIN_ENTRIES_FOR_UNUSUAL) continue;
    const usual = past.reduce((s, r) => s + r.total, 0) / count;
    if (e.amount >= usual * 2 && e.amount - usual >= MIN_DIFFERENCE) {
      out.push({ ...e, usual, basedOn: count });
    }
  }
  return out.sort((a, b) => b.amount - a.amount);
}
