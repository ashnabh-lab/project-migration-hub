import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Workspace, Panel, DataStatus, ConsentNeeded } from "@/components/app/Workspace";
import { usePlanning } from "@/components/app/use-planning";
import { metadata } from "@/components/app/page-metadata";
import { PushReminders } from "@/components/app/PushReminders";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { saveBill, updateBillState, nextBill } from "@/lib/planning.functions";
import { reminderOffset } from "@/lib/planning";
import { addMonths, addDays, monthStart, formatMonth, formatINR } from "@/lib/format";
export const Route = createFileRoute("/bills")({
  validateSearch: z.object({ month: z.string().optional() }),
  head: () =>
    metadata(
      "Bills & calendar",
      "Plan utilities, EMIs, premiums, school fees and fixed-deposit maturity dates.",
    ),
  component: Page,
});
function Page() {
  return (
    <Workspace
      title="Stay one step ahead of due dates"
      subtitle="A calmer calendar for bills, family commitments and deposit maturities."
    >
      <Bills />
    </Workspace>
  );
}
function Bills() {
  const q = usePlanning(),
    qc = useQueryClient();
  const fn = useServerFn(saveBill),
    stateFn = useServerFn(updateBillState),
    nextFn = useServerFn(nextBill);
  const [f, setF] = useState({
    name: "",
    amount: "",
    date: "",
    type: "utility",
    repeat: false,
    remind: false,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["planning"] });
  const save = useMutation({
    mutationFn: () =>
      fn({
        data: {
          name: f.name,
          amount: Number(f.amount),
          dueDate: f.date,
          billType: f.type as "utility" | "emi" | "insurance" | "school" | "fd",
          repeatsMonthly: f.repeat,
          remindersEnabled: f.remind,
        },
      }),
    onSuccess: async () => {
      setF({ name: "", amount: "", date: "", type: "utility", repeat: false, remind: false });
      await refresh();
    },
  });
  const update = useMutation({ mutationFn: stateFn, onSuccess: refresh }),
    next = useMutation({ mutationFn: nextFn, onSuccess: refresh });
  const search = Route.useSearch(),
    navigate = Route.useNavigate();
  if (!q.data) return <DataStatus query={q} />;
  const d = q.data;
  if (!d.consents.some((c) => c.data_type === "bills" && c.granted))
    return <ConsentNeeded type="bills" />;
  const start =
    search.month && /^\d{4}-\d{2}$/.test(search.month) ? `${search.month}-01` : monthStart(d.today);
  const end = addDays(addMonths(start, 1), -1);
  const days = Number(end.slice(8));
  const offset = new Date(`${start}T00:00:00Z`).getUTCDay();
  const visible = d.bills.filter((b) => b.due_date >= start && b.due_date <= end);
  return (
    <div className="grid gap-6">
      <div className="rounded-xl border border-warning/20 bg-warning-soft p-4 text-xs leading-relaxed">
        Email reminders are not active: an owned sender domain is needed. Due dates and reminders
        also show on this page.
      </div>
      <PushReminders
        consented={d.consents.some((c) => c.data_type === "notifications" && c.granted)}
      />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Your bill calendar">
          <div className="my-4 flex justify-between items-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void navigate({ search: { month: addMonths(start, -1).slice(0, 7) } })}
            >
              Previous month
            </Button>
            <p className="font-semibold">{formatMonth(start, "en", true)}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void navigate({ search: { month: addMonths(start, 1).slice(0, 7) } })}
            >
              Next month
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[10px]">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((x) => (
              <span key={x} className="py-2 text-muted-foreground">
                {x}
              </span>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={`blank${i}`} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const date = `${start.slice(0, 7)}-${String(i + 1).padStart(2, "0")}`;
              const items = visible.filter((b) => b.due_date === date);
              return (
                <div
                  key={date}
                  className={`min-h-20 rounded-lg border p-2 text-left ${date === d.today ? "bg-secondary" : "bg-card"}`}
                >
                  <p className="font-semibold">{i + 1}</p>
                  {items.map((b) => (
                    <p
                      key={b.id}
                      className={`mt-1 break-words text-[9px] ${b.paid ? "text-muted-foreground line-through" : "text-primary"}`}
                    >
                      {b.name}
                    </p>
                  ))}
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Showing {visible.length} bills in this month. FD maturities are money coming due, not
            expenses.
          </p>
        </Panel>
        <Panel title="Add a date to your calendar">
          <form
            className="mt-5 grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <label className="finance-label">
              Bill or maturity name
              <input
                className="finance-input"
                required
                value={f.name}
                onChange={(e) => setF({ ...f, name: e.target.value })}
              />
            </label>
            <label className="finance-label">
              Amount (₹)
              <input
                className="finance-input"
                type="number"
                min="0.01"
                step="any"
                required
                value={f.amount}
                onChange={(e) => setF({ ...f, amount: e.target.value })}
              />
            </label>
            <label className="finance-label">
              Due date
              <input
                className="finance-input"
                type="date"
                required
                value={f.date}
                onChange={(e) => setF({ ...f, date: e.target.value })}
              />
            </label>
            <label className="finance-label">
              Type
              <Select value={f.type} onValueChange={(type) => setF({ ...f, type })}>
                <SelectTrigger aria-label="Bill type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[
                    ["utility", "Utility"],
                    ["emi", "EMI"],
                    ["insurance", "Insurance premium"],
                    ["school", "School fees"],
                    ["fd", "FD maturity"],
                  ].map(([v, label]) => (
                    <SelectItem key={v} value={v ?? ""}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="text-xs flex items-center gap-2">
              <input
                type="checkbox"
                checked={f.repeat}
                onChange={(e) => setF({ ...f, repeat: e.target.checked })}
              />
              Repeats monthly
            </label>
            <label className="text-xs flex items-center gap-2">
              <input
                type="checkbox"
                checked={f.remind}
                onChange={(e) => setF({ ...f, remind: e.target.checked })}
              />
              Remind me 7 days before, 1 day before and on the day
            </label>
            <Button type="submit" disabled={save.isPending}>
              Save bill
            </Button>
          </form>
        </Panel>
      </div>
      <Panel
        title="All upcoming & paid bills"
        description="Mark paid without silently adding an expense. Record an expense separately in Trends if needed."
      >
        {d.bills.length === 0 ? (
          <p className="text-sm">No bills yet.</p>
        ) : (
          d.bills.map((b) => {
            const offset = reminderOffset(d.today, b.due_date, b.paid, b.reminders_enabled);
            return (
              <div
                key={b.id}
                className="grid gap-3 border-b py-4 sm:grid-cols-[minmax(0,1fr)_auto]"
              >
                <div>
                  <p className="text-sm font-semibold">
                    {b.name} <span className="finance-badge ml-2">{b.bill_type}</span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatINR(b.amount)} · {b.due_date} ·{" "}
                    {b.paid ? "Paid" : b.due_date < d.today ? "Overdue" : "Upcoming"}
                  </p>
                  {offset !== null && (
                    <p className="mt-2 text-xs text-warning">
                      {offset === 0
                        ? "Due today"
                        : `Due in ${offset} ${offset === 1 ? "day" : "days"}`}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => update.mutate({ data: { id: b.id, paid: !b.paid } })}
                  >
                    {b.paid ? "Mark unpaid" : "Mark paid"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      update.mutate({ data: { id: b.id, reminders: !b.reminders_enabled } })
                    }
                  >
                    {b.reminders_enabled ? "Switch reminders off" : "Switch reminders on"}
                  </Button>
                  {b.paid && b.repeats_monthly && (
                    <Button size="sm" onClick={() => next.mutate({ data: { id: b.id } })}>
                      Create next month
                    </Button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </Panel>
      {(save.isError || update.isError || next.isError) && (
        <p role="alert" className="text-destructive">
          Could not save. Check your date, amount and consent.
        </p>
      )}
    </div>
  );
}
