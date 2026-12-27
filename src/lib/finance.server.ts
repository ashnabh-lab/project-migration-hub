import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

type Client = SupabaseClient<Database>;

/**
 * Adds the entries that recurring items owe up to `today`. The date is moved forward first and
 * only the caller that moved it adds the entry, so two visits at once cannot add it twice.
 */
export async function applyRecurring(supabase: Client, today: string) {
  const result = await supabase.rpc("apply_due_recurring", { _today: today });
  if (result.error) throw new Error(result.error.message);
}
