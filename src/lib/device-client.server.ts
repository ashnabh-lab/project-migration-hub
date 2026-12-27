import { createClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";
import { authenticateRequest } from "@/integrations/supabase/auth-factory.server";
import type { Database } from "@/integrations/supabase/types";

export async function deviceClient(userId: string, sessionKey: string) {
  const identity = await authenticateRequest(getRequest());
  if (!identity || identity.userId !== userId) throw new Error("Unauthorized");
  const url = process.env["SUPABASE_URL"],
    key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Cloud unavailable");
  return createClient<Database>(url, key, {
    global: {
      headers: { Authorization: `Bearer ${identity.accessToken}`, "x-app-session-key": sessionKey },
    },
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
  });
}
