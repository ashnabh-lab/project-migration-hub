import { createMiddleware } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Private data needs a signed-in user who passed the second step on this device and is still
 * active. The database policies check the same thing again.
 */
export const requireVerified = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const { checkSecurity } = await import("./security.server");
    const { status, cur } = await checkSecurity();
    if (status !== "ok" || cur?.userId !== context.userId) throw new Error("SECOND_STEP_REQUIRED");
    const { deviceClient } = await import("./device-client.server");
    const supabase = await deviceClient(context.userId, cur.sessionKey);
    const { logAccess } = await import("./private-fields.server");
    await logAccess(context.userId, "verified request", "financial data");
    return next({ context: { supabase, sessionKey: cur.sessionKey } });
  });
