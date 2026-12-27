import { describe, expect, it } from "vitest";
import { practiceSchema, practicePage, practiceRow, practiceTotals } from "@/lib/practice";
describe("isolated sample workspace", () => {
  const settings = { record_count: 1000, anchor_date: "2026-12-27", generator_version: 1 };
  it("provides all 1000 distinct fictional records in bounded pages", () => {
    const rows = Array.from({ length: 20 }, (_, p) => practicePage(settings, p)).flat();
    expect(rows).toHaveLength(1000);
    expect(new Set(rows.map((r) => r.id)).size).toBe(1000);
    expect(rows.every((r) => r.sample && r.amount > 0 && r.date <= "2026-12-27")).toBe(true);
    expect(practicePage(settings, 20)).toEqual([]);
  });
  it("reproduces saved fictional data without reading any real account", () => {
    expect(practiceRow(settings, 0)).toEqual({
      id: "sample-1",
      kind: "income",
      amount: 28000,
      category: "Salary",
      date: "2026-12-27",
      sample: true,
    });
    expect(practiceRow(settings, 1)).toEqual(practiceRow({ ...settings }, 1));
    expect(practiceTotals({ ...settings, record_count: 120 })).toEqual({
      income: 224000,
      spending: 173640,
    });
  });
  it("requires explicit confirmation and limits the stored sample size", () => {
    expect(
      practiceSchema.safeParse({ count: 1000, confirmation: "CREATE SAMPLE DATA" }).success,
    ).toBe(true);
    expect(
      practiceSchema.safeParse({ count: 1001, confirmation: "CREATE SAMPLE DATA" }).success,
    ).toBe(false);
    expect(practiceSchema.safeParse({ count: 500 }).success).toBe(false);
  });
});
