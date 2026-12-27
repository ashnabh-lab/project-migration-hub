import { describe, it, expect } from "vitest";
import {
  monthlySaving,
  monthsUntil,
  emergencyTarget,
  allocationDrift,
  reminderOffset,
  challengeStreak,
  marketChange,
  parseHoldings,
  allowedCommentary,
} from "@/lib/planning";
import { compareWithAverage, type MonthRow } from "@/lib/trends";
describe("goal planning", () => {
  it("spreads a zero-return shortfall over remaining months", () =>
    expect(monthlySaving(120000, 24000, 12, 0).required).toBe(8000));
  it("uses end-of-month contributions with an explicitly assumed return", () =>
    expect(monthlySaving(120000, 0, 12, 12.68250301319698).required).toBeCloseTo(
      (120000 * 0.01) / (1.01 ** 12 - 1),
      5,
    ));
  it("reports an overdue goal as due now", () =>
    expect(monthlySaving(50000, 10000, 0, 8)).toEqual({ required: 40000, dueNow: true }));
  it("needs no contribution if saved funds already reach the target", () =>
    expect(monthlySaving(50000, 60000, 12, 0).required).toBe(0));
  it("uses clamped month-end dates", () => expect(monthsUntil("2026-01-31", "2026-02-28")).toBe(1));
  it("calculates months of average expenses", () => expect(emergencyTarget(25000, 6)).toBe(150000));
});
describe("financial boundaries", () => {
  it("alerts only beyond five percentage points", () => {
    expect(
      allocationDrift({ stocks: 45 }, { stocks: 40 }).find((x) => x.asset === "stocks"),
    ).toBeUndefined();
    expect(
      allocationDrift({ stocks: 45.1 }, { stocks: 40 }).find((x) => x.asset === "stocks")?.delta,
    ).toBeCloseTo(5.1);
  });
  it("reminds seven days, one day, and on the date only", () => {
    expect(reminderOffset("2026-12-20", "2026-12-27", false, true)).toBe(7);
    expect(reminderOffset("2026-12-26", "2026-12-27", false, true)).toBe(1);
    expect(reminderOffset("2026-12-27", "2026-12-27", false, true)).toBe(0);
    expect(reminderOffset("2026-12-25", "2026-12-27", false, true)).toBeNull();
  });
  it("does not remind for paid or disabled bills", () => {
    expect(reminderOffset("2026-12-27", "2026-12-27", true, true)).toBeNull();
    expect(reminderOffset("2026-12-27", "2026-12-27", false, false)).toBeNull();
  });
  it("counts challenges only from recorded net savings and consecutive targets", () => {
    expect(
      challengeStreak(
        [
          { month: "2026-12-01", target: 1000 },
          { month: "2026-11-01", target: 1000 },
          { month: "2026-10-01", target: 1000 },
        ],
        { "2026-12-01": 500, "2026-11-01": 1500, "2026-10-01": 2000 },
        "2026-12-27",
      ),
    ).toBe(2);
  });
  it("does not flag a rising category with incomplete three-month history", () => {
    const rows: MonthRow[] = [
      { month: "2026-11-01", kind: "expense", category: "food", total: 1000, entries: 5 },
      { month: "2026-12-01", kind: "expense", category: "food", total: 10000, entries: 5 },
    ];
    expect(compareWithAverage(rows, "2026-12-01").items[0]?.rising).toBe(false);
  });
});
describe("market and portfolio", () => {
  it("shows no long-term change without a dated starting observation", () =>
    expect(marketChange([{ observed_on: "2026-12-27", value: 200 }], 3)).toBeNull());
  it("uses dates and values for the chosen horizon", () =>
    expect(
      marketChange(
        [
          { observed_on: "2023-12-27", value: 100 },
          { observed_on: "2026-12-27", value: 125 },
        ],
        3,
      )?.percent,
    ).toBe(25));
  it("imports quoted names and explicit price source and date", () =>
    expect(
      parseHoldings(
        'name,asset_type,units,invested,price,price_date,price_source\n"Family, fund",mutual_funds,10,1000,120,2026-12-27,sample',
      )[0],
    ).toMatchObject({
      name: "Family, fund",
      price: 120,
      priceSource: "sample",
      priceDate: "2026-12-27",
    }));
  it("rejects an impossible price date instead of dropping a row", () =>
    expect(() =>
      parseHoldings(
        "name,asset_type,units,invested,price,price_date,price_source\nExample,stocks,1,100,120,2026-02-30,sample",
      ),
    ).toThrow());
  it("refuses explicit security recommendations", () => {
    expect(allowedCommentary("Buy XYZ ETF today")).toBe(false);
    expect(allowedCommentary("Interest rates can affect borrowing costs and bond prices.")).toBe(
      true,
    );
  });
});
