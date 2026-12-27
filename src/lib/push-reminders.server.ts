import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { addDays } from "./format";
import { decryptField, logAccess } from "./private-fields.server";
import { planReminders, reminderNotification } from "./push-reminders";
import { pushSendingConfigured, sendPush } from "./push-send.server";

/** Stays well inside one request's outbound limit; a later run picks up the rest. */
const MAX_SENDS_PER_RUN = 200;
const PAGE = 100;

function checked<T>(result: { data: T; error: { message: string } | null }) {
  if (result.error) throw new Error("Unable to prepare bill reminders");
  return result.data;
}

export async function runBillReminders(origin: string) {
  if (!pushSendingConfigured()) return { configured: false, sent: 0 };
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  let lastId = "00000000-0000-0000-0000-000000000000";
  let sent = 0;
  let attempts = 0;
  while (attempts < MAX_SENDS_PER_RUN) {
    const bills = checked(
      await supabaseAdmin
        .from("bills")
        .select("id,user_id,bill_type,due_date,paid,reminders_enabled,push_reminded_on" as const)
        .eq("paid", false)
        .eq("reminders_enabled", true)
        .in("due_date", [today, addDays(today, 1), addDays(today, 7)])
        .or(`push_reminded_on.is.null,push_reminded_on.neq.${today}`)
        .gt("id", lastId)
        .order("id")
        .limit(PAGE),
    );
    const last = bills?.at(-1);
    if (!bills || !last) break;
    lastId = last.id;
    const users = [...new Set(bills.map((b) => b.user_id))];
    const [devices, consents, signedOut] = await Promise.all([
      supabaseAdmin
        .from("push_devices")
        .select("id,user_id,token_enc,session_key")
        .in("user_id", users)
        .order("created_at", { ascending: false })
        .limit(1000),
      supabaseAdmin
        .from("data_consents")
        .select("user_id,data_type,granted")
        .in("user_id", users)
        .in("data_type", ["bills", "notifications"]),
      supabaseAdmin
        .from("app_sessions")
        .select("session_key")
        .in("user_id", users)
        .not("revoked_at", "is", null),
    ]);
    const due = planReminders({
      today,
      bills,
      devices: checked(devices) ?? [],
      consents: checked(consents) ?? [],
      signedOutSessions: new Set((checked(signedOut) ?? []).map((s) => s.session_key)),
    });
    for (const { bill, offset, devices: targets } of due) {
      if (attempts >= MAX_SENDS_PER_RUN) break;
      // Logged before the claim, so a failure here leaves the reminder due.
      await logAccess(bill.user_id, "push reminder", "bills");
      // Claim first: a second run at the same moment gets no row back and sends nothing.
      const claimed = checked(
        await supabaseAdmin
          .from("bills")
          .update({ push_reminded_on: today })
          .eq("id", bill.id)
          .eq("paid", false)
          .eq("reminders_enabled", true)
          .or(`push_reminded_on.is.null,push_reminded_on.neq.${today}`)
          .select("id"),
      );
      if (!claimed?.length) continue;
      const message = reminderNotification(bill.bill_type, offset);
      let delivered = 0;
      let failed = 0;
      for (const device of targets) {
        attempts += 1;
        try {
          const token = await decryptField(device.token_enc, device.user_id);
          const result = token ? await sendPush(token, message, origin) : "gone";
          if (result === "sent") delivered += 1;
          if (result === "failed") failed += 1;
          if (result === "gone")
            checked(await supabaseAdmin.from("push_devices").delete().eq("id", device.id));
        } catch {
          // A dropped connection counts as a failed send, so the claim below is released.
          failed += 1;
          console.error("A push reminder could not be sent to a device");
        }
      }
      sent += delivered;
      // Nothing arrived anywhere: release the claim so a later run today tries again.
      if (!delivered && failed)
        checked(
          await supabaseAdmin.from("bills").update({ push_reminded_on: null }).eq("id", bill.id),
        );
    }
  }
  return { configured: true, sent };
}
