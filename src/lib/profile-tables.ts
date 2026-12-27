import { z } from "zod";

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable();
const money = z.number().min(0).max(1e12);
const moneyPos = z.number().positive().max(1e12);
const rate = z.number().min(0).max(100).nullable();
const text = z.string().trim().min(1).max(80);

/** What each family-profile list stores. Only these fields are ever written. */
export const TABLE_SCHEMAS = {
  income_sources: z.object({
    name: text,
    kind: z.enum(["regular", "occasional"]),
    amount: moneyPos,
    frequency: z.enum(["monthly", "yearly", "irregular"]),
  }),
  family_members: z.object({ relationship: text, age_band: text }),
  savings_accounts: z.object({
    kind: z.enum(["savings", "fd"]),
    bank_name: text,
    // Last 4 digits only — never a full account number.
    last4: z
      .string()
      .regex(/^\d{4}$/)
      .nullable(),
    balance: money,
    interest_rate: rate,
    maturity_date: date,
  }),
  loans: z.object({
    name: text,
    lender: z.string().trim().max(80).nullable(),
    outstanding: money,
    emi_amount: moneyPos.nullable(),
    emi_day: z.number().int().min(1).max(31).nullable(),
    interest_rate: rate,
    end_date: date,
  }),
  insurance_policies: z.object({
    kind: z.enum(["life", "health", "vehicle", "other"]),
    provider: text,
    cover_amount: moneyPos.nullable(),
    premium: moneyPos.nullable(),
    renewal_date: date,
  }),
  goals: z.object({
    name: text,
    term: z.enum(["short", "medium"]).nullable(),
    target_amount: moneyPos,
    saved_amount: money,
    target_date: date,
  }),
} as const;

export type ProfileTable = keyof typeof TABLE_SCHEMAS;
export const PROFILE_TABLES = Object.keys(TABLE_SCHEMAS) as ProfileTable[];
export type Row = { id: string } & Record<string, string | number | null>;
