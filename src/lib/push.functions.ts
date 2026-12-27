import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireVerified } from "./require-verified";

async function hash(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const getPushDevice = createServerFn({ method: "GET" })
  .middleware([requireVerified])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const found = await supabaseAdmin
      .from("push_devices")
      .select("id")
      .eq("user_id", context.userId)
      .eq("session_key", context.sessionKey)
      .limit(1);
    if (found.error) throw new Error("Unable to check notifications");
    return { registered: !!found.data?.length };
  });

export const savePushDevice = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .validator((d) => z.object({ token: z.string().min(20).max(4096) }).parse(d))
  .handler(async ({ context, data }) => {
    const consent = await context.supabase
      .from("data_consents")
      .select("granted")
      .eq("data_type", "notifications")
      .maybeSingle();
    if (consent.error || !consent.data?.granted) throw new Error("Notification consent required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { encryptField, logAccess } = await import("./private-fields.server");
    await logAccess(context.userId, "write", "notifications");
    // One registration per signed-in device; a browser shared by two people follows the latest.
    const old = await supabaseAdmin
      .from("push_devices")
      .delete()
      .eq("user_id", context.userId)
      .eq("session_key", context.sessionKey);
    if (old.error) throw new Error("Unable to turn on notifications");
    const saved = await supabaseAdmin.from("push_devices").upsert(
      {
        user_id: context.userId,
        session_key: context.sessionKey,
        token_enc: await encryptField(data.token, context.userId),
        token_hash: await hash(data.token),
      },
      { onConflict: "token_hash" },
    );
    if (saved.error) throw new Error("Unable to turn on notifications");
    return { ok: true };
  });

export const removePushDevice = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const removed = await supabaseAdmin
      .from("push_devices")
      .delete()
      .eq("user_id", context.userId)
      .eq("session_key", context.sessionKey);
    if (removed.error) throw new Error("Unable to turn off notifications");
    return { ok: true };
  });

export const sendTestPush = createServerFn({ method: "POST" })
  .middleware([requireVerified])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { decryptField } = await import("./private-fields.server");
    const { sendPush } = await import("./push-send.server");
    const found = await supabaseAdmin
      .from("push_devices")
      .select("token_enc")
      .eq("user_id", context.userId)
      .eq("session_key", context.sessionKey)
      .limit(1);
    const token = await decryptField(found.data?.[0]?.token_enc ?? null, context.userId);
    if (!token) throw new Error("Turn on notifications on this device first");
    const result = await sendPush(
      token,
      { title: "Personal Fin", body: "Bill reminders will arrive on this device." },
      new URL(getRequest().url).origin,
    );
    if (result !== "sent") throw new Error("The test notification could not be sent");
    return { ok: true };
  });
