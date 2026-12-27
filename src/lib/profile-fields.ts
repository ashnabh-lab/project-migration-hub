import { formatDate, formatINRShort, type Lang } from "./format";
import type { T, TKey } from "./i18n";
import type { ProfileTable, Row } from "./profile-tables";

export type FieldType = "text" | "money" | "percent" | "day" | "date" | "last4" | "choice";
export type FieldDef = {
  name: string;
  label: TKey;
  type: FieldType;
  required?: boolean;
  initial?: string;
  options?: Array<{ value: string; label: TKey | null; text?: string }>;
};

type Section = {
  title: TKey;
  hint: TKey;
  empty: TKey;
  fields: FieldDef[];
  primary: (row: Row, t: T, lang: Lang) => string;
  secondary: (row: Row, t: T, lang: Lang) => string;
};

const AGE_BANDS = ["0-5", "6-17", "18-25", "26-40", "41-60", "60+"];
const RELATIONS: Array<[string, TKey]> = [
  ["self", "relSelf"],
  ["spouse", "relSpouse"],
  ["son", "relSon"],
  ["daughter", "relDaughter"],
  ["father", "relFather"],
  ["mother", "relMother"],
  ["sibling", "relSibling"],
  ["other", "relOther"],
];

const num = (v: string | number | null | undefined) =>
  v === null || v === undefined || v === "" ? null : Number(v);
const str = (v: string | number | null | undefined) =>
  v === null || v === undefined ? "" : String(v);
const join = (parts: Array<string | null | false>) => parts.filter(Boolean).join(" · ");

function optionLabel(field: FieldDef | undefined, value: string, t: T): string {
  const o = field?.options?.find((x) => x.value === value);
  if (!o) return value;
  return o.label ? t(o.label) : (o.text ?? value);
}

export const SECTIONS: Record<ProfileTable, Section> = {
  income_sources: {
    title: "secIncome",
    hint: "secIncomeHint",
    empty: "secIncomeEmpty",
    fields: [
      { name: "name", label: "fSource", type: "text", required: true },
      {
        name: "kind",
        label: "fIncomeType",
        type: "choice",
        initial: "regular",
        options: [
          { value: "regular", label: "regular" },
          { value: "occasional", label: "occasional" },
        ],
      },
      { name: "amount", label: "amount", type: "money", required: true },
      {
        name: "frequency",
        label: "fHowOften",
        type: "choice",
        initial: "monthly",
        options: [
          { value: "monthly", label: "freqMonthly" },
          { value: "yearly", label: "freqYearly" },
          { value: "irregular", label: "freqIrregular" },
        ],
      },
    ],
    primary: (r) => str(r["name"]),
    secondary: (r, t, lang) =>
      join([
        formatINRShort(num(r["amount"]) ?? 0, lang),
        optionLabel(SECTIONS.income_sources.fields[3], str(r["frequency"]), t),
        optionLabel(SECTIONS.income_sources.fields[1], str(r["kind"]), t),
      ]),
  },
  family_members: {
    title: "secFamily",
    hint: "secFamilyHint",
    empty: "secFamilyEmpty",
    fields: [
      {
        name: "relationship",
        label: "fRelationship",
        type: "choice",
        initial: "self",
        options: RELATIONS.map(([value, label]) => ({ value, label })),
      },
      {
        name: "age_band",
        label: "fAgeBand",
        type: "choice",
        initial: "26-40",
        options: AGE_BANDS.map((value) => ({ value, label: null, text: value })),
      },
    ],
    primary: (r, t) => optionLabel(SECTIONS.family_members.fields[0], str(r["relationship"]), t),
    secondary: (r, t) => `${str(r["age_band"])} ${t("years")}`,
  },
  savings_accounts: {
    title: "secSavings",
    hint: "secSavingsHint",
    empty: "secSavingsEmpty",
    fields: [
      {
        name: "kind",
        label: "fIncomeType",
        type: "choice",
        initial: "savings",
        options: [
          { value: "savings", label: "kSavings" },
          { value: "fd", label: "kFd" },
        ],
      },
      { name: "bank_name", label: "fBank", type: "text", required: true },
      { name: "last4", label: "fLast4", type: "last4" },
      { name: "balance", label: "fBalance", type: "money", required: true },
      { name: "interest_rate", label: "fRate", type: "percent" },
      { name: "maturity_date", label: "fMaturity", type: "date" },
    ],
    primary: (r, t) =>
      join([str(r["bank_name"]), r["last4"] ? `••${str(r["last4"])}` : null]) +
      ` — ${optionLabel(SECTIONS.savings_accounts.fields[0], str(r["kind"]), t)}`,
    secondary: (r, t, lang) =>
      join([
        formatINRShort(num(r["balance"]) ?? 0, lang),
        num(r["interest_rate"]) !== null && `${num(r["interest_rate"])}%`,
        r["maturity_date"]
          ? t("matures", { date: formatDate(str(r["maturity_date"]), lang) })
          : null,
      ]),
  },
  loans: {
    title: "secLoans",
    hint: "secLoansHint",
    empty: "secLoansEmpty",
    fields: [
      { name: "name", label: "fLoanType", type: "text", required: true },
      { name: "lender", label: "fLender", type: "text" },
      { name: "outstanding", label: "fOutstanding", type: "money", required: true },
      { name: "emi_amount", label: "fEmi", type: "money" },
      { name: "emi_day", label: "fEmiDay", type: "day" },
      { name: "interest_rate", label: "fRate", type: "percent" },
      { name: "end_date", label: "fEndDate", type: "date" },
    ],
    primary: (r) => join([str(r["name"]), str(r["lender"]) || null]),
    secondary: (r, t, lang) =>
      join([
        formatINRShort(num(r["outstanding"]) ?? 0, lang),
        num(r["emi_amount"]) !== null &&
          t("emi", { amount: formatINRShort(num(r["emi_amount"]) ?? 0, lang) }),
      ]),
  },
  insurance_policies: {
    title: "secInsurance",
    hint: "secInsuranceHint",
    empty: "secInsuranceEmpty",
    fields: [
      {
        name: "kind",
        label: "fIncomeType",
        type: "choice",
        initial: "life",
        options: [
          { value: "life", label: "kLife" },
          { value: "health", label: "kHealth" },
          { value: "vehicle", label: "kVehicle" },
          { value: "other", label: "kOther" },
        ],
      },
      { name: "provider", label: "fProvider", type: "text", required: true },
      { name: "cover_amount", label: "fCover", type: "money" },
      { name: "premium", label: "fPremium", type: "money" },
      { name: "renewal_date", label: "fRenewal", type: "date" },
    ],
    primary: (r, t) =>
      `${str(r["provider"])} — ${optionLabel(SECTIONS.insurance_policies.fields[0], str(r["kind"]), t)}`,
    secondary: (r, t, lang) =>
      join([
        num(r["cover_amount"]) !== null &&
          t("cover", { amount: formatINRShort(num(r["cover_amount"]) ?? 0, lang) }),
        num(r["premium"]) !== null &&
          t("aYear", { amount: formatINRShort(num(r["premium"]) ?? 0, lang) }),
        r["renewal_date"] ? t("renews", { date: formatDate(str(r["renewal_date"]), lang) }) : null,
      ]),
  },
  goals: {
    title: "secGoals",
    hint: "secGoalsHint",
    empty: "secGoalsEmpty",
    fields: [
      { name: "name", label: "fGoalName", type: "text", required: true },
      {
        name: "term",
        label: "fTerm",
        type: "choice",
        initial: "short",
        options: [
          { value: "short", label: "termShort" },
          { value: "medium", label: "termMedium" },
        ],
      },
      { name: "target_amount", label: "fTarget", type: "money", required: true },
      { name: "saved_amount", label: "fSavedSoFar", type: "money" },
      { name: "target_date", label: "fTargetDate", type: "date" },
    ],
    primary: (r) => str(r["name"]),
    secondary: (r, t, lang) =>
      join([
        t("ofTarget", {
          saved: formatINRShort(num(r["saved_amount"]) ?? 0, lang),
          target: formatINRShort(num(r["target_amount"]) ?? 0, lang),
        }),
        r["target_date"] ? t("byDate", { date: formatDate(str(r["target_date"]), lang) }) : null,
      ]),
  },
};

/** Turns the form's text values into what the server stores; returns the first problem instead when there is one. */
export function toValues(
  fields: FieldDef[],
  form: Record<string, string>,
  t: T,
): { values: Record<string, string | number | null> } | { problem: string } {
  const values: Record<string, string | number | null> = {};
  for (const f of fields) {
    const raw = (form[f.name] ?? "").trim();
    if (f.required && raw === "") return { problem: t("fieldNeeded", { field: t(f.label) }) };
    if (f.type === "money" || f.type === "percent" || f.type === "day") {
      const n = raw === "" ? null : Number(raw);
      if (n !== null && !Number.isFinite(n))
        return { problem: t("fieldNeeded", { field: t(f.label) }) };
      if (
        f.required &&
        !(n !== null && n > 0) &&
        f.name !== "balance" &&
        f.name !== "outstanding"
      ) {
        return { problem: t("fieldNeeded", { field: t(f.label) }) };
      }
      if (f.type === "day" && n !== null && (n < 1 || n > 31 || !Number.isInteger(n))) {
        return { problem: t("fieldNeeded", { field: t(f.label) }) };
      }
      values[f.name] =
        f.name === "saved_amount" ? (n ?? 0) : n !== null && n <= 0 && !f.required ? null : n;
    } else if (f.type === "last4") {
      if (raw !== "" && !/^\d{4}$/.test(raw)) return { problem: t("last4Invalid") };
      values[f.name] = raw === "" ? null : raw;
    } else {
      values[f.name] = raw === "" ? null : raw;
    }
  }
  return { values };
}

export function toForm(fields: FieldDef[], row: Row | null): Record<string, string> {
  const form: Record<string, string> = {};
  for (const f of fields) form[f.name] = row ? str(row[f.name]) : (f.initial ?? "");
  return form;
}
