import { z } from "zod";
export const practiceSchema = z.object({
  count: z.union([z.literal(120), z.literal(500), z.literal(1000)]),
  confirmation: z.literal("CREATE SAMPLE DATA"),
});
export type PracticeSettings = {
  record_count: number;
  anchor_date: string;
  generator_version: number;
};
const CATEGORIES = [
  "Groceries",
  "School fees",
  "Travel",
  "Medicines",
  "Utilities",
  "Festival shopping",
  "Family meals",
  "Household supplies",
];
/** Version 1 is deterministic: saved settings reproduce the same fictional dataset. */
export function practiceRow(settings: PracticeSettings, index: number) {
  if (index < 0 || index >= settings.record_count || !Number.isInteger(index))
    throw new Error("Sample row out of range");
  const date = new Date(`${settings.anchor_date}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - Math.floor((index * 365) / settings.record_count));
  const income = index % 15 === 0;
  return {
    id: `sample-${index + 1}`,
    kind: income ? "income" : "expense",
    amount: income ? 28000 + (index % 3) * 2000 : 150 + ((index * 137) % 2850),
    category: income ? "Salary" : (CATEGORIES[index % CATEGORIES.length] ?? "Groceries"),
    date: date.toISOString().slice(0, 10),
    sample: true as const,
  };
}
export function practicePage(settings: PracticeSettings, page: number) {
  const offset = Math.max(0, Math.floor(page)) * 50;
  return Array.from({ length: Math.max(0, Math.min(50, settings.record_count - offset)) }, (_, i) =>
    practiceRow(settings, offset + i),
  );
}
export function practiceTotals(settings: PracticeSettings) {
  let income = 0,
    spending = 0;
  for (let i = 0; i < settings.record_count; i++) {
    const row = practiceRow(settings, i);
    if (row.kind === "income") income += row.amount;
    else spending += row.amount;
  }
  return { income, spending };
}
