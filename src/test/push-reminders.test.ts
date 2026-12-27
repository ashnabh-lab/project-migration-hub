import { describe, expect, it } from "vitest";
import { planReminders, reminderNotification, type DueBill } from "@/lib/push-reminders";

const today = "2027-03-01";
const bill = (over: Partial<DueBill> = {}): DueBill => ({
  id: "b1",
  user_id: "u1",
  bill_type: "school",
  due_date: "2027-03-08",
  paid: false,
  reminders_enabled: true,
  push_reminded_on: null,
  ...over,
});
const plan = (bills: DueBill[], over: { granted?: string[]; signedOut?: string[] } = {}) =>
  planReminders({
    today,
    bills,
    devices: [{ id: "d1", user_id: "u1", session_key: "phone" }],
    consents: (over.granted ?? ["bills", "notifications"]).map((data_type) => ({
      user_id: "u1",
      data_type,
      granted: true,
    })),
    signedOutSessions: new Set(over.signedOut),
  });

describe("bill push reminders", () => {
  it("reminds 7 days before, 1 day before and on the due date, on no other day", () => {
    expect(plan([bill()]).map((r) => r.offset)).toEqual([7]);
    expect(plan([bill({ due_date: "2027-03-02" })]).map((r) => r.offset)).toEqual([1]);
    expect(plan([bill({ due_date: today })]).map((r) => r.offset)).toEqual([0]);
    for (const due_date of ["2027-02-28", "2027-03-03", "2027-03-07", "2027-03-09"])
      expect(plan([bill({ due_date })])).toEqual([]);
  });
  it("skips paid bills and bills with reminders switched off", () => {
    expect(plan([bill({ paid: true })])).toEqual([]);
    expect(plan([bill({ reminders_enabled: false })])).toEqual([]);
  });
  it("sends only with both bill and notification consent", () => {
    expect(plan([bill()], { granted: ["bills"] })).toEqual([]);
    expect(plan([bill()], { granted: ["notifications"] })).toEqual([]);
  });
  it("does not remind twice on one day or reach a signed-out device", () => {
    expect(plan([bill({ push_reminded_on: today })])).toEqual([]);
    expect(plan([bill()], { signedOut: ["phone"] })).toEqual([]);
  });
  it("never puts a bill's name or amount in the notification", () => {
    expect(reminderNotification("school", 1)).toEqual({
      title: "Due tomorrow",
      body: "A school fee is due tomorrow. Open Personal Fin to see it.",
    });
  });
});
