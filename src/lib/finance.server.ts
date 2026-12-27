import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { nextOccurrence } from "./format";

type Client = SupabaseClient<Database>;

/**
 * Adds the entries that recurring items owe up to `today`. The date is moved forward first and
 * only the caller that moved it adds the entry, so two visits at once cannot add it twice.
 */
export async function applyRecurring(supabase: Client, today: string) {
  const due = await supabase
    .from("recurring_entries")
    .select("*")
    .eq("active", true)
    .lte("next_date", today)
    .limit(50);
  if (due.error) throw new Error(due.error.message);
  for (const item of due.data) {
    let date = item.next_date;
    for (let i = 0; i < 60 && date <= today; i++) {
      const next = nextOccurrence(date, item.frequency as "weekly" | "monthly" | "yearly");
      const moved = await supabase
        .from("recurring_entries")
        .update({ next_date: next })
        .eq("id", item.id)
        .eq("next_date", date)
        .select("id");
      if (moved.error) throw new Error(moved.error.message);
      if (moved.data.length === 0) break;
      const ins = await supabase.from("transactions").insert({
        kind: item.kind,
        amount: item.amount,
        category: item.category,
        payment_mode: item.payment_mode,
        note: item.note,
        occurred_on: date,
        source: "recurring",
        recurring_id: item.id,
      });
      if (ins.error) throw new Error(ins.error.message);
      date = next;
    }
  }
}
