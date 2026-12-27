/** Every table that holds rows belonging to one user. */
export const EXPORT_TABLES = [
  "transactions",
  "goals",
  "budgets",
  "bills",
  "profiles",
  "income_sources",
  "family_members",
  "savings_accounts",
  "loans",
  "insurance_policies",
  "recurring_entries",
  "portfolio_holdings",
  "saving_challenges",
  "planning_settings",
  "data_consents",
  "consent_events",
  "app_sessions",
  "mfa_factors",
  "mfa_recovery_codes",
  "push_devices",
  "user_roles",
  "account_cleanup_registry",
  "practice_workspaces",
  "data_access_events",
] as const;
export type ExportTable = (typeof EXPORT_TABLES)[number];

export type ExportRequest = { table: ExportTable; offset: number; cutoff?: string };
export type ExportPage = { json: string; count: number; cutoff: string | null };

/** Reads every page of every table until each one comes back empty. */
export async function collectExport(fetchPage: (request: ExportRequest) => Promise<ExportPage>) {
  const result: Partial<Record<ExportTable, unknown[]>> = {};
  for (const table of EXPORT_TABLES) {
    const rows: unknown[] = [];
    let offset = 0;
    let cutoff: string | null = null;
    for (;;) {
      const page: ExportPage = await fetchPage({ table, offset, ...(cutoff ? { cutoff } : {}) });
      if (page.count === 0) break;
      rows.push(...(JSON.parse(page.json) as unknown[]));
      offset += page.count;
      cutoff = page.cutoff;
    }
    result[table] = rows;
  }
  return result;
}
