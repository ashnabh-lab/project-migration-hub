import type { Kind } from "./categories";

export type ParsedRow = {
  date: string; // YYYY-MM-DD
  description: string;
  amount: number;
  kind: Kind;
  category: string;
};

export function parseCsv(text: string): string[][] {
  const firstLines = text.split(/\r?\n/).slice(0, 20).join("\n");
  const count = (ch: string) => firstLines.split(ch).length;
  const delimiter = count("\t") > count(",") ? "\t" : count(";") > count(",") ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell.trim());
      cell = "";
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell.trim());
  if (row.some((c) => c !== "")) rows.push(row);
  return rows;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Indian bank formats: 05/03/2026, 05-03-26, 05-Mar-2026, 5 Mar 2026, 2026-03-05. Day comes first. */
export function parseDate(raw: string): string | null {
  const s = raw.trim().split(/\s+\d{1,2}:\d{2}/)[0] ?? "";
  let y: number;
  let m: number;
  let d: number;
  let match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (match) {
    [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  } else if ((match = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/.exec(s))) {
    [d, m, y] = [Number(match[1]), Number(match[2]), Number(match[3])];
  } else if ((match = /^(\d{1,2})[-/ ]([A-Za-z]{3})[A-Za-z]*[-/ ,]+(\d{2}|\d{4})$/.exec(s))) {
    d = Number(match[1]);
    m = MONTHS.indexOf((match[2] ?? "").toLowerCase()) + 1;
    y = Number(match[3]);
  } else return null;
  if (y < 100) y += 2000;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCDate() !== d) return null;
  return date.toISOString().slice(0, 10);
}

export function parseAmount(raw: string): number {
  const cleaned = raw.replace(/[₹,\s]|rs\.?|inr/gi, "").replace(/(dr|cr)\.?$/i, "");
  const negative = /^\(.*\)$/.test(cleaned) || cleaned.startsWith("-");
  const n = Number(cleaned.replace(/[()\-+]/g, ""));
  if (!Number.isFinite(n)) return 0;
  return negative ? -n : n;
}

const RULES: Array<[RegExp, string, Kind]> = [
  [/salary|sal cr|payroll|wages/i, "salary", "income"],
  [/interest|int\.? ?pd|int cr/i, "interest", "income"],
  [
    /swiggy|zomato|grocery|kirana|bigbasket|blinkit|zepto|dmart|restaurant|dairy|milk|sweets/i,
    "food",
    "expense",
  ],
  [/rent|maintenance|society/i, "rent", "expense"],
  [
    /electric|bijli|discom|recharge|airtel|jio|vodafone|bsnl|dth|gas|lpg|water|broadband|bill/i,
    "bills",
    "expense",
  ],
  [
    /petrol|fuel|hpcl|bpcl|iocl|indian oil|uber|ola|rapido|irctc|railway|bus|metro|fastag/i,
    "transport",
    "expense",
  ],
  [/school|college|tuition|fees|coaching|books/i, "education", "expense"],
  [/hospital|pharma|medical|chemist|clinic|doctor|diagnostic|apollo/i, "health", "expense"],
  [/emi|loan|nach|ach d/i, "emi", "expense"],
  [/insurance|lic|premium/i, "insurance", "expense"],
  [/amazon|flipkart|myntra|meesho|ajio|mall|store|mart/i, "shopping", "expense"],
];

export function autoCategory(description: string, kind: Kind): string {
  for (const [pattern, category, ruleKind] of RULES) {
    if (ruleKind === kind && pattern.test(description)) return category;
  }
  return kind === "income" ? "other_income" : "other";
}

/** Long digit runs (account or card numbers) keep only their last 4 digits. */
export function maskNumbers(text: string): string {
  return text.replace(/\d{9,}/g, (run) => `••••${run.slice(-4)}`);
}

function findColumn(header: string[], patterns: RegExp[]): number {
  for (const p of patterns) {
    const i = header.findIndex((h) => p.test(h));
    if (i >= 0) return i;
  }
  return -1;
}

export type StatementResult =
  { ok: true; rows: ParsedRow[]; skipped: number } | { ok: false; reason: "no_header" | "no_rows" };

export function parseStatement(text: string): StatementResult {
  const table = parseCsv(text);
  const headerIndex = table.findIndex((r) => {
    const cells = r.map((c) => c.toLowerCase());
    return (
      cells.some((c) => /date/.test(c)) &&
      cells.some((c) => /amount|debit|credit|withdraw|deposit/.test(c))
    );
  });
  const header = table[headerIndex];
  if (!header) return { ok: false, reason: "no_header" };
  const h = header.map((c) => c.toLowerCase());
  const dateCol = findColumn(h, [/^(txn|tran|transaction)\.? ?date/, /^date/, /date/]);
  const descCol = findColumn(h, [/narration|description|particular|remark|detail/]);
  const debitCol = findColumn(h, [/withdraw/, /debit/, /^dr\b/]);
  const creditCol = findColumn(h, [/deposit/, /credit/, /^cr\b/]);
  const amountCol = findColumn(h, [/^amount/, /amount/]);
  const typeCol = findColumn(h, [/dr ?\/ ?cr|cr ?\/ ?dr|^type|txn type/]);

  const rows: ParsedRow[] = [];
  let skipped = 0;
  for (const cells of table.slice(headerIndex + 1)) {
    const date = parseDate(cells[dateCol] ?? "");
    let amount = 0;
    let kind: Kind = "expense";
    const debit = debitCol >= 0 ? Math.abs(parseAmount(cells[debitCol] ?? "")) : 0;
    const credit = creditCol >= 0 ? Math.abs(parseAmount(cells[creditCol] ?? "")) : 0;
    if (debit > 0 || credit > 0) {
      amount = debit > 0 ? debit : credit;
      kind = debit > 0 ? "expense" : "income";
    } else if (amountCol >= 0) {
      const rawAmount = cells[amountCol] ?? "";
      const value = parseAmount(rawAmount);
      const type = (typeCol >= 0 ? (cells[typeCol] ?? "") : rawAmount).toLowerCase();
      amount = Math.abs(value);
      kind = /cr|credit|deposit/.test(type)
        ? "income"
        : value < 0 || /dr|debit/.test(type)
          ? "expense"
          : "expense";
    }
    if (!date || amount <= 0) {
      skipped++;
      continue;
    }
    const description = maskNumbers(cells[descCol] ?? "").slice(0, 200);
    rows.push({ date, description, amount, kind, category: autoCategory(description, kind) });
  }
  if (rows.length === 0) return { ok: false, reason: "no_rows" };
  return { ok: true, rows, skipped };
}

export function duplicateKey(r: { date: string; amount: number; kind: string }): string {
  return `${r.date}|${r.kind}|${r.amount.toFixed(2)}`;
}
