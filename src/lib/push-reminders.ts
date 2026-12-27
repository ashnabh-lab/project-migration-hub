import { reminderOffset } from "./planning";

export type DueBill = {
  id: string;
  user_id: string;
  bill_type: string;
  due_date: string;
  paid: boolean;
  reminders_enabled: boolean;
  push_reminded_on: string | null;
};
export type PushTarget = { id: string; user_id: string; session_key: string | null };

const LABELS: Record<string, string> = {
  utility: "A utility bill",
  emi: "An EMI",
  insurance: "An insurance premium",
  school: "A school fee",
  fd: "A fixed-deposit maturity",
};

/**
 * Notifications pass through Google and can show on a locked screen, so they say what kind of
 * date is coming and when. Never the name or the amount.
 */
export function reminderNotification(billType: string, offset: 7 | 1 | 0) {
  const when = offset === 0 ? "today" : offset === 1 ? "tomorrow" : "in 7 days";
  return {
    title: offset === 0 ? "Due today" : offset === 1 ? "Due tomorrow" : "Due in 7 days",
    body: `${LABELS[billType] ?? "A bill"} is due ${when}. Open Personal Fin to see it.`,
  };
}

/** Which bills get a push today, and on which of the person's devices. */
export function planReminders<B extends DueBill, D extends PushTarget>(input: {
  today: string;
  bills: B[];
  devices: D[];
  consents: { user_id: string; data_type: string; granted: boolean | null }[];
  signedOutSessions: Set<string>;
}) {
  const allowed = (userId: string, type: string) =>
    input.consents.some((c) => c.user_id === userId && c.data_type === type && c.granted);
  return input.bills.flatMap((bill) => {
    const offset = reminderOffset(input.today, bill.due_date, bill.paid, bill.reminders_enabled);
    if (offset === null || bill.push_reminded_on === input.today) return [];
    if (!allowed(bill.user_id, "bills") || !allowed(bill.user_id, "notifications")) return [];
    const devices = input.devices.filter(
      (d) =>
        d.user_id === bill.user_id &&
        !(d.session_key && input.signedOutSessions.has(d.session_key)),
    );
    return devices.length ? [{ bill, offset, devices }] : [];
  });
}
