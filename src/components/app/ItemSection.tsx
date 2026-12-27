import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { SECTIONS, toForm, toValues } from "@/lib/profile-fields";
import { deleteItem, saveItem } from "@/lib/profile.functions";
import type { ProfileTable, Row } from "@/lib/profile-tables";

import { BigInput, Chips, ErrorNote, Field, FormSheet } from "./ui";

export const FAMILY_KEY = ["family"] as const;

export function ItemForm({
  table,
  row,
  open,
  onOpenChange,
}: {
  table: ProfileTable;
  row: Row | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useLang();
  const section = SECTIONS[table];
  const qc = useQueryClient();
  const save = useServerFn(saveItem);
  const [form, setForm] = useState<Record<string, string>>(() => toForm(section.fields, row));
  const [problem, setProblem] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (values: Record<string, string | number | null>) =>
      save({ data: { table, id: row?.id ?? null, values } }),
    onSuccess: async () => {
      onOpenChange(false);
      await qc.invalidateQueries();
    },
  });

  const set = (name: string, value: string) => setForm((f) => ({ ...f, [name]: value }));
  const submit = () => {
    const result = toValues(section.fields, form, t);
    if ("problem" in result) {
      setProblem(result.problem);
      return;
    }
    setProblem(null);
    mutation.mutate(result.values);
  };

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t(section.title)}
      description={t(section.hint)}
    >
      {section.fields.map((f) => {
        const label =
          f.required || f.type === "choice" ? t(f.label) : `${t(f.label)} (${t("optional")})`;
        const value = form[f.name] ?? "";
        if (f.type === "choice") {
          return (
            <Field key={f.name} label={label}>
              <Chips
                label={label}
                value={value}
                onChange={(v) => set(f.name, v)}
                options={(f.options ?? []).map((o) => ({
                  value: o.value,
                  label: o.label ? t(o.label) : (o.text ?? o.value),
                }))}
              />
            </Field>
          );
        }
        const numeric =
          f.type === "money" || f.type === "percent" || f.type === "day" || f.type === "last4";
        return (
          <Field key={f.name} label={label}>
            <BigInput
              type={f.type === "date" ? "date" : "text"}
              inputMode={
                f.type === "last4" || f.type === "day" ? "numeric" : numeric ? "decimal" : "text"
              }
              maxLength={f.type === "last4" ? 4 : f.type === "day" ? 2 : 80}
              value={value}
              onChange={(e) =>
                set(
                  f.name,
                  f.type === "last4" || f.type === "day"
                    ? e.target.value.replace(/\D/g, "")
                    : numeric
                      ? e.target.value.replace(/[^0-9.]/g, "")
                      : e.target.value,
                )
              }
            />
          </Field>
        );
      })}
      {problem && (
        <p role="alert" className="font-medium text-destructive">
          {problem}
        </p>
      )}
      {mutation.isError && <ErrorNote error={mutation.error} />}
      <Button size="xl" onClick={submit} disabled={mutation.isPending}>
        {mutation.isPending ? t("loading") : t("save")}
      </Button>
    </FormSheet>
  );
}

/** One list of the family profile: its items with edit and delete, and an Add button. */
export function ItemSection({
  table,
  rows,
  showHint = true,
  extra,
}: {
  table: ProfileTable;
  rows: Row[];
  showHint?: boolean;
  extra?: (row: Row) => ReactNode;
}) {
  const { t, lang } = useLang();
  const section = SECTIONS[table];
  const qc = useQueryClient();
  const remove = useServerFn(deleteItem);
  const [editing, setEditing] = useState<Row | null>(null);
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const del = useMutation({
    mutationFn: (id: string) => remove({ data: { table, id } }),
    onSuccess: () => qc.invalidateQueries(),
  });

  const openForm = (row: Row | null) => {
    setEditing(row);
    setFormKey((k) => k + 1);
    setOpen(true);
  };

  return (
    <div className="grid gap-3">
      {showHint && <p className="text-muted-foreground">{t(section.hint)}</p>}
      {rows.length === 0 ? (
        <p className="rounded-xl bg-muted px-4 py-3 text-muted-foreground">{t(section.empty)}</p>
      ) : (
        <ul className="grid gap-2">
          {rows.map((row) => (
            <li key={row.id} className="rounded-xl border bg-card p-3">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{section.primary(row, t, lang)}</p>
                  <p className="text-sm text-muted-foreground">{section.secondary(row, t, lang)}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    className="size-12 rounded-xl"
                    aria-label={`${t("edit")}: ${section.primary(row, t, lang)}`}
                    onClick={() => openForm(row)}
                  >
                    <Pencil className="size-5" />
                  </Button>
                  <Button
                    variant="ghost"
                    className="size-12 rounded-xl text-destructive"
                    aria-label={`${t("delete")}: ${section.primary(row, t, lang)}`}
                    disabled={del.isPending}
                    onClick={() => {
                      if (window.confirm(t("confirmDelete"))) del.mutate(row.id);
                    }}
                  >
                    <Trash2 className="size-5" />
                  </Button>
                </div>
              </div>
              {extra?.(row)}
            </li>
          ))}
        </ul>
      )}
      {del.isError && <ErrorNote error={del.error} />}
      <Button
        variant="outline"
        size="touch"
        className="border-2 border-primary text-primary"
        onClick={() => openForm(null)}
      >
        <Plus /> {t("add")}
      </Button>
      <ItemForm key={formKey} table={table} row={editing} open={open} onOpenChange={setOpen} />
    </div>
  );
}
