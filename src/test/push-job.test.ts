import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
}));
const send = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client.server", () => {
  const from = (table: string) => {
    const filters: ((row: Record<string, unknown>) => boolean)[] = [];
    let action: "read" | "update" | "delete" = "read";
    let change: Record<string, unknown> = {};
    const rows = () => (db.tables[table] ?? []).filter((row) => filters.every((f) => f(row)));
    const query = {
      select: () => query,
      order: () => query,
      limit: () => query,
      update: (values: Record<string, unknown>) => {
        action = "update";
        change = values;
        return query;
      },
      delete: () => {
        action = "delete";
        return query;
      },
      eq: (key: string, value: unknown) => {
        filters.push((r) => r[key] === value);
        return query;
      },
      gt: (key: string, value: string) => {
        filters.push((r) => String(r[key]) > value);
        return query;
      },
      in: (key: string, values: unknown[]) => {
        filters.push((r) => values.includes(r[key]));
        return query;
      },
      not: (key: string) => {
        filters.push((r) => r[key] != null);
        return query;
      },
      or: (expression: string) => {
        const day = expression.split(".neq.")[1];
        filters.push((r) => r["push_reminded_on"] !== day);
        return query;
      },
      then: (resolve: (result: unknown) => void) => {
        const found = rows();
        if (action === "update") found.forEach((r) => Object.assign(r, change));
        if (action === "delete")
          db.tables[table] = (db.tables[table] ?? []).filter((r) => !found.includes(r));
        resolve({ data: found.map((r) => ({ ...r })), error: null });
      },
    };
    return query;
  };
  return { supabaseAdmin: { from } };
});
vi.mock("@/lib/private-fields.server", () => ({
  decryptField: async (token: string) => token,
  logAccess: async () => undefined,
}));
vi.mock("@/lib/push-send.server", () => ({ pushSendingConfigured: () => true, sendPush: send }));
import { runBillReminders } from "@/lib/push-reminders.server";

const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const bill = () => db.tables["bills"]?.[0];

describe("daily reminder run", () => {
  beforeEach(() => {
    send.mockReset();
    db.tables = {
      bills: [
        {
          id: "b1",
          user_id: "u1",
          bill_type: "emi",
          due_date: today,
          paid: false,
          reminders_enabled: true,
          push_reminded_on: null,
        },
      ],
      push_devices: [{ id: "d1", user_id: "u1", token_enc: "device-one", session_key: "s1" }],
      data_consents: ["bills", "notifications"].map((data_type) => ({
        user_id: "u1",
        data_type,
        granted: true,
      })),
      app_sessions: [],
    };
  });
  it("sends once, however often it runs that day", async () => {
    send.mockResolvedValue("sent");
    await expect(runBillReminders("https://app.example")).resolves.toMatchObject({ sent: 1 });
    await expect(runBillReminders("https://app.example")).resolves.toMatchObject({ sent: 0 });
    expect(send).toHaveBeenCalledTimes(1);
  });
  it("tries again in a later run when the send fails", async () => {
    send.mockResolvedValueOnce("failed").mockResolvedValue("sent");
    await runBillReminders("https://app.example");
    expect(bill()?.["push_reminded_on"]).toBeNull();
    await expect(runBillReminders("https://app.example")).resolves.toMatchObject({ sent: 1 });
  });
  it("keeps the reminder due when the connection drops", async () => {
    send.mockRejectedValueOnce(new Error("network")).mockResolvedValue("sent");
    await runBillReminders("https://app.example");
    expect(bill()?.["push_reminded_on"]).toBeNull();
    await expect(runBillReminders("https://app.example")).resolves.toMatchObject({ sent: 1 });
  });
  it("forgets a browser that dropped its registration", async () => {
    send.mockResolvedValue("gone");
    await runBillReminders("https://app.example");
    expect(db.tables["push_devices"]).toEqual([]);
  });
});
