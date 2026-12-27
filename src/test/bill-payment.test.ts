import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const chain = {
      middleware: () => chain,
      validator: () => chain,
      handler: (handler: unknown) => handler,
    };
    return chain;
  },
}));
vi.mock("@/lib/require-verified", () => ({ requireVerified: {} }));

import { markBillPaid } from "@/lib/finance.functions";

type Row = Record<string, unknown>;

/** Just enough of the data client: `eq` filters decide which rows a read or update touches. */
function fakeClient(bill: Row) {
  const expenses: Row[] = [];
  const client = {
    from(table: string) {
      const filters: Array<[string, unknown]> = [];
      let patch: Row | null = null;
      const matches = () => filters.every(([column, value]) => bill[column] === value);
      const query = {
        select: () => query,
        eq: (column: string, value: unknown) => {
          filters.push([column, value]);
          return query;
        },
        update: (values: Row) => {
          patch = values;
          return query;
        },
        insert: async (values: Row) => {
          if (table === "transactions") expenses.push(values);
          return { error: null };
        },
        maybeSingle: async () => ({ data: matches() ? { ...bill } : null, error: null }),
        then: (resolve: (result: { data: Row[]; error: null }) => void) => {
          const hit = matches();
          if (hit && patch) Object.assign(bill, patch);
          resolve({ data: hit ? [{ id: bill["id"] }] : [], error: null });
        },
      };
      return query;
    },
  };
  return { client, expenses };
}

const pay = markBillPaid as unknown as (args: unknown) => Promise<unknown>;

describe("a monthly bill due on the 31st", () => {
  it("moves to the end of February and comes back to the 31st in March", async () => {
    const bill = {
      id: "bill-2",
      name: "Rent",
      amount: 500,
      due_date: "2027-01-31",
      due_day: 31,
      repeats_monthly: true,
      paid: false,
    };
    const { client } = fakeClient(bill);
    const request = {
      data: { id: "bill-2", today: "2027-01-31", addExpense: false },
      context: { supabase: client },
    };

    await pay(request);
    expect(bill.due_date).toBe("2027-02-28");
    await pay(request);
    expect(bill.due_date).toBe("2027-03-31");
  });
});

describe("paying a one-off bill", () => {
  it("adds only one expense when the same payment is sent again", async () => {
    const { client, expenses } = fakeClient({
      id: "bill-1",
      name: "School fee",
      amount: 500,
      due_date: "2026-12-30",
      repeats_monthly: false,
      paid: false,
    });
    const request = {
      data: { id: "bill-1", today: "2026-12-27", addExpense: true },
      context: { supabase: client },
    };

    await pay(request);
    await pay(request);

    expect(expenses).toHaveLength(1);
  });
});
