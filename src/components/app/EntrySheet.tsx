import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { categoriesFor, LAST_PAYMENT_MODE, PAYMENT_MODES, type Kind } from "@/lib/categories";
import { addEntry, updateEntry } from "@/lib/finance.functions";
import { todayISO } from "@/lib/format";
import { useLang } from "@/lib/i18n";

import { BigInput, Chips, ErrorNote, Field, FormSheet } from "./ui";

export type EditableEntry = {
  id: string;
  kind: string;
  amount: number;
  category: string;
  occurred_on: string;
  payment_mode: string;
  note: string | null;
};

export function EntrySheet({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: EditableEntry | null;
}) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const add = useServerFn(addEntry);
  const update = useServerFn(updateEntry);

  const [kind, setKind] = useState<Kind>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("food");
  const [date, setDate] = useState(todayISO());
  const [mode, setMode] = useState("cash");
  const [note, setNote] = useState("");
  const [repeat, setRepeat] = useState("none");
  const [more, setMore] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setProblem(null);
    if (editing) {
      setKind(editing.kind === "income" ? "income" : "expense");
      setAmount(String(editing.amount));
      setCategory(editing.category);
      setDate(editing.occurred_on);
      setMode(editing.payment_mode);
      setNote(editing.note ?? "");
      setMore(true);
    } else {
      setKind("expense");
      setAmount("");
      setCategory("food");
      setDate(todayISO());
      setMode(window.localStorage.getItem(LAST_PAYMENT_MODE) ?? "cash");
      setNote("");
      setMore(false);
    }
    setRepeat("none");
  }, [open, editing]);

  const save = useMutation({
    mutationFn: async () => {
      const entry = {
        kind,
        amount: Number(amount),
        category,
        date,
        paymentMode: mode,
        note: note.trim() || null,
      };
      if (editing) return update({ data: { id: editing.id, entry } });
      return add({
        data: {
          entry: {
            ...entry,
            repeat: repeat === "none" ? null : (repeat as "weekly" | "monthly" | "yearly"),
          },
          today: todayISO(),
        },
      });
    },
    onSuccess: async () => {
      window.localStorage.setItem(LAST_PAYMENT_MODE, mode);
      toast.success(t("entrySaved"));
      onOpenChange(false);
      await qc.invalidateQueries();
    },
  });

  const submit = () => {
    if (!(Number(amount) > 0)) {
      setProblem(t("amountNeeded"));
      return;
    }
    setProblem(null);
    save.mutate();
  };

  const switchKind = (k: string) => {
    const next: Kind = k === "income" ? "income" : "expense";
    setKind(next);
    setCategory(next === "income" ? "salary" : "food");
  };

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? t("editEntry") : t("newEntry")}
    >
      <Chips
        label={t("category")}
        value={kind}
        onChange={switchKind}
        options={[
          { value: "expense", label: t("expense") },
          { value: "income", label: t("income") },
        ]}
      />
      <Field label={t("amount")}>
        <BigInput
          autoFocus
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
          placeholder="0"
          className="h-16 text-3xl font-bold md:text-3xl"
          aria-invalid={problem ? true : undefined}
        />
        {problem && (
          <p role="alert" className="font-medium text-destructive">
            {problem}
          </p>
        )}
      </Field>
      <Field label={t("category")}>
        <Chips
          label={t("category")}
          value={category}
          onChange={setCategory}
          options={categoriesFor(kind).map((c) => ({ value: c.id, label: c[lang], icon: c.icon }))}
        />
      </Field>
      {more ? (
        <>
          <Field label={t("date")}>
            <BigInput
              type="date"
              value={date}
              max={todayISO()}
              onChange={(e) => setDate(e.target.value || todayISO())}
            />
          </Field>
          <Field label={t("paidBy")}>
            <Chips
              label={t("paidBy")}
              value={mode}
              onChange={setMode}
              options={PAYMENT_MODES.map((m) => ({ value: m.id, label: m[lang], icon: m.icon }))}
            />
          </Field>
          <Field label={`${t("note")} (${t("optional")})`}>
            <BigInput value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
          </Field>
          {!editing && (
            <Field label={t("repeat")}>
              <Chips
                label={t("repeat")}
                value={repeat}
                onChange={setRepeat}
                options={[
                  { value: "none", label: t("repeatNone") },
                  { value: "weekly", label: t("weekly") },
                  { value: "monthly", label: t("monthly") },
                  { value: "yearly", label: t("yearly") },
                ]}
              />
            </Field>
          )}
        </>
      ) : (
        <Button
          variant="ghost"
          size="touch"
          className="justify-start px-2 text-primary underline"
          onClick={() => setMore(true)}
        >
          {t("moreDetails")}
        </Button>
      )}
      {save.isError && <ErrorNote error={save.error} />}
      <Button size="xl" onClick={submit} disabled={save.isPending}>
        {save.isPending ? t("loading") : t("save")}
      </Button>
    </FormSheet>
  );
}
