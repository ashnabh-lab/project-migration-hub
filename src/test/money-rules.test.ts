import { describe, expect, it } from "vitest";

import {
  formatINR,
  formatINRShort,
  savingsRate,
  addMonths,
  nextDayOfMonth,
  resumeDate,
} from "@/lib/format";
import { hotp, verifyTotp, base32Encode } from "@/lib/totp";
import { compareWithAverage, unusualSpends, type MonthRow } from "@/lib/trends";
import { parseStatement, parseDate, maskNumbers } from "@/lib/csv";

describe("INR format", () => {
  it("groups digits the Indian way", () => {
    expect(formatINR(150000)).toBe("₹1,50,000");
    expect(formatINR(12345678)).toBe("₹1,23,45,678");
  });
  it("uses lakh and crore for big amounts", () => {
    expect(formatINRShort(150000)).toBe("₹1.5 lakh");
    expect(formatINRShort(20000000)).toBe("₹2 crore");
    expect(formatINRShort(99999)).toBe("₹99,999");
    expect(formatINRShort(250000, "hi")).toBe("₹2.5 लाख");
  });
});

describe("savings rate", () => {
  it("is the share of income not spent", () => {
    expect(savingsRate(40000, 30000)).toBe(25);
    expect(savingsRate(20000, 25000)).toBe(-25);
  });
  it("is not shown without income", () => {
    expect(savingsRate(0, 500)).toBeNull();
  });
});

describe("dates", () => {
  it("keeps month ends valid", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
  });
  it("finds the next EMI day", () => {
    expect(nextDayOfMonth("2026-12-27", 5)).toBe("2027-01-05");
    expect(nextDayOfMonth("2026-12-03", 5)).toBe("2026-12-05");
    expect(nextDayOfMonth("2027-02-10", 31)).toBe("2027-02-28");
  });
});

describe("authenticator codes", () => {
  const secret = new TextEncoder().encode("12345678901234567890");
  it("matches the RFC 6238 test vector", async () => {
    expect(await hotp(secret, Math.floor(59 / 30))).toBe("287082");
  });
  it("accepts the current code and rejects a wrong or old one", async () => {
    const b32 = base32Encode(secret);
    expect(await verifyTotp(b32, "287082", 59_000)).toBe(1);
    expect(await verifyTotp(b32, "000000", 59_000)).toBeNull();
    expect(await verifyTotp(b32, "287082", 59_000 + 5 * 60_000)).toBeNull();
  });
});

describe("trends", () => {
  const row = (month: string, category: string, total: number, entries = 5): MonthRow => ({
    month,
    kind: "expense",
    category,
    total,
    entries,
  });
  it("does not compare without three earlier months of data", () => {
    const r = compareWithAverage(
      [row("2026-11-01", "food", 5000), row("2026-12-01", "food", 9000)],
      "2026-12-01",
    );
    expect(r.enough).toBe(false);
    expect(r.monthsWithData).toBe(1);
  });
  it("flags a category rising above the 3-month average", () => {
    const rows = [
      row("2026-09-01", "food", 5000),
      row("2026-10-01", "food", 5000),
      row("2026-11-01", "food", 5000),
      row("2026-12-01", "food", 7000),
      row("2026-12-01", "bills", 100),
    ];
    const r = compareWithAverage(rows, "2026-12-01");
    expect(r.enough).toBe(true);
    const food = r.items.find((i) => i.category === "food");
    expect(food?.changePct).toBe(40);
    expect(food?.rising).toBe(true);
    expect(r.items.find((i) => i.category === "bills")?.rising).toBe(false);
  });
  it("flags a spend twice the usual, only with five past entries", () => {
    const rows = [row("2026-10-01", "food", 3000, 6), row("2026-11-01", "health", 1000, 2)];
    const entries = [
      { id: "a", amount: 2500, category: "food", occurred_on: "2026-12-02", note: null },
      { id: "b", amount: 700, category: "food", occurred_on: "2026-12-03", note: null },
      { id: "c", amount: 9000, category: "health", occurred_on: "2026-12-04", note: null },
    ];
    const out = unusualSpends(entries, rows, "2026-12-01");
    expect(out.map((o) => o.id)).toEqual(["a"]);
    expect(out[0]?.usual).toBe(500);
  });
});

describe("bank statement import", () => {
  it("reads day-first dates", () => {
    expect(parseDate("05/03/2026")).toBe("2026-03-05");
    expect(parseDate("5-Mar-26")).toBe("2026-03-05");
    expect(parseDate("2026-03-05")).toBe("2026-03-05");
    expect(parseDate("hello")).toBeNull();
  });
  it("reads debit and credit columns and guesses categories", () => {
    const csv = [
      "Account statement",
      "Txn Date,Narration,Withdrawal Amt,Deposit Amt,Balance",
      '01/12/2026,"SALARY DEC, ACME",,"45,000.00","60,000.00"',
      "03/12/2026,UPI-SWIGGY-123456789012,350.00,,59650.00",
      "bad row,,,,",
    ].join("\n");
    const r = parseStatement(csv);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.skipped).toBe(1);
    expect(r.rows[0]).toMatchObject({
      date: "2026-12-01",
      amount: 45000,
      kind: "income",
      category: "salary",
    });
    expect(r.rows[1]).toMatchObject({ amount: 350, kind: "expense", category: "food" });
    expect(r.rows[1]?.description).toBe("UPI-SWIGGY-••••9012");
  });
  it("never keeps full account numbers", () => {
    expect(maskNumbers("NEFT 123456789012345 RAM")).toBe("NEFT ••••2345 RAM");
  });
});

describe("restarting a paused repeating entry", () => {
  it("keeps the day it was first due, even when restarted in a short month", () => {
    const entry = { next_date: "2026-12-31", due_day: 31, frequency: "monthly" };
    expect(resumeDate("2027-02-10", entry)).toBe("2027-02-28");
    expect(resumeDate("2027-03-10", entry)).toBe("2027-03-31");
  });
});
