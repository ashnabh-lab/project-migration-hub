import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ManageAccountButton } from "@lovable.dev/lovable-auth-js";
import { Workspace, Panel } from "@/components/app/Workspace";
import { metadata } from "@/components/app/page-metadata";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable-client";
import { DATA_TYPES, PURPOSES } from "@/lib/planning";
import { readConsent, changeConsent } from "@/lib/planning.functions";
import { exportMyDataPage, eraseMyAppData, EXPORT_TABLES } from "@/lib/privacy.functions";
import {
  getSecurityOverview,
  signOutDevice,
  regenerateRecoveryCodes,
} from "@/lib/security.functions";
export const Route = createFileRoute("/profile")({
  head: () =>
    metadata(
      "Privacy & security",
      "Choose data consent, view history, export or erase your records and manage account security.",
    ),
  component: Page,
});
function Page() {
  return (
    <Workspace
      title="Your data, on your terms"
      subtitle="Choose what to share, see why it’s used, and change your mind at any time."
      publicPage
    >
      <Privacy />
    </Workspace>
  );
}
function Privacy() {
  const { data: session } = lovable.auth.useSession(),
    qc = useQueryClient();
  const read = useServerFn(readConsent),
    change = useServerFn(changeConsent),
    exportFn = useServerFn(exportMyDataPage),
    eraseFn = useServerFn(eraseMyAppData),
    securityFn = useServerFn(getSecurityOverview),
    revokeFn = useServerFn(signOutDevice),
    recoveryFn = useServerFn(regenerateRecoveryCodes);
  const [file, setFile] = useState<Blob | null>(null),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState(""),
    [recovery, setRecovery] = useState<string[]>([]);
  const q = useQuery({
    queryKey: ["consents", session?.user.id],
    queryFn: () => read(),
    enabled: !!session,
    retry: false,
  });
  const sec = useQuery({
    queryKey: ["security-overview", session?.user.id],
    queryFn: () => securityFn(),
    enabled: !!session,
    retry: false,
  });
  const update = useMutation({
    mutationFn: change,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["consents"] });
      await qc.invalidateQueries({ queryKey: ["planning"] });
      setFile(null);
    },
  });
  const revoke = useMutation({
    mutationFn: revokeFn,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["security-overview"] }),
  });
  const rec = useMutation({
    mutationFn: () => recoveryFn(),
    onSuccess: (r) => setRecovery(r.codes),
  });
  const exp = useMutation({
    mutationFn: async () => {
      const result: Record<string, unknown> = {};
      for (const table of EXPORT_TABLES) {
        const rows: unknown[] = [];
        let offset = 0;
        for (;;) {
          const page = await exportFn({ data: { table, offset } });
          rows.push(...(JSON.parse(page.json) as unknown[]));
          if (page.count === 0) break;
          offset += page.count;
        }
        result[table] = rows;
      }
      setFile(
        new Blob(
          [JSON.stringify({ exportedAt: new Date().toISOString(), data: result }, null, 2)],
          { type: "application/json" },
        ),
      );
    },
  });
  const erase = useMutation({
    mutationFn: () => eraseFn({ data: { confirmation: confirm as "DELETE MY DATA" } }),
    onSuccess: async () => {
      setFile(null);
      await qc.invalidateQueries();
    },
  });
  if (!session)
    return (
      <Panel title="Sign in to manage your choices">
        <p className="mt-3 text-sm">Your consent and data controls are private to your account.</p>
        <Button asChild className="mt-4">
          <Link to="/">Go to sign in</Link>
        </Button>
      </Panel>
    );
  return (
    <div className="grid gap-6">
      <Panel
        title="Separate consent for each data type"
        description="All types start off. Granting consent enables the purpose below; withdrawing stops reads, new collection and processing in that feature. Existing records stay until you erase them."
      >
        {q.isError ? (
          <p role="alert">Could not load your choices.</p>
        ) : q.isPending ? (
          <p>Loading your choices…</p>
        ) : (
          DATA_TYPES.map((type) => {
            const granted = q.data.current.some((c) => c.data_type === type && c.granted);
            return (
              <div
                key={type}
                className="grid gap-3 border-b py-5 sm:grid-cols-[minmax(0,1fr)_auto]"
              >
                <div>
                  <h3 className="text-sm font-semibold capitalize">{type}</h3>
                  <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
                    {PURPOSES[type]}
                  </p>
                  {type === "notifications" && (
                    <p className="mt-2 text-xs text-warning">
                      Delivery is not active: email domain and web push connection are not set up.
                    </p>
                  )}
                </div>
                <Button
                  variant={granted ? "outline" : "default"}
                  size="sm"
                  disabled={update.isPending}
                  onClick={() => update.mutate({ data: { type, granted: !granted } })}
                >
                  {granted ? `Withdraw ${type} consent` : `Allow ${type}`}
                </Button>
              </div>
            );
          })
        )}
      </Panel>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Download my data"
          description="Prepare a complete JSON export of your own application records, including withdrawn-consent records. An authenticator-verified device is required."
        >
          <Button variant="outline" onClick={() => exp.mutate()} disabled={exp.isPending}>
            {exp.isPending ? "Preparing your export…" : "Prepare my data download"}
          </Button>
          {file && (
            <Button
              className="ml-2"
              onClick={() => {
                const url = URL.createObjectURL(file),
                  a = document.createElement("a");
                a.href = url;
                a.download = "personal-fin-my-data.json";
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 30000);
              }}
            >
              Download my data
            </Button>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Export stays in this open page, not browser storage. It includes private data; store it
            safely.
          </p>
        </Panel>
        <Panel
          title="Erase my app data & delete my account"
          description="These are two separate actions. First erase app records, then delete your sign-in account from Manage account. Deleting only the sign-in account does not erase app records."
        >
          <label className="finance-label">
            Type DELETE MY DATA to erase all app records
            <input
              className="finance-input"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </label>
          <Button
            className="mt-3"
            variant="destructive"
            disabled={confirm !== "DELETE MY DATA" || erase.isPending}
            onClick={() => {
              if (
                window.confirm(
                  "Permanently erase all your app records, consents, financial details and authenticator setup?",
                )
              )
                erase.mutate();
            }}
          >
            Erase my app data
          </Button>
          <div className="mt-4">
            <ManageAccountButton
              client={lovable.auth}
              locale="en"
              onError={(e) => setError(e.message)}
            >
              <Button variant="outline">Manage account / delete sign-in</Button>
            </ManageAccountButton>
          </div>
          {erase.isSuccess && (
            <p className="mt-3 text-sm">
              Your app records were erased. Now open Manage account to delete your sign-in account.
            </p>
          )}
        </Panel>
      </div>
      <Panel
        title="Consent history"
        description="The purpose and policy version are recorded with each choice. Showing the latest 50 changes."
      >
        <div className="overflow-x-auto">
          <table className="finance-table">
            <thead>
              <tr>
                <th>Data type</th>
                <th>Choice</th>
                <th>When</th>
                <th>Policy</th>
              </tr>
            </thead>
            <tbody>
              {q.data?.history.map((e) => (
                <tr key={e.id}>
                  <td>{e.data_type}</td>
                  <td>{e.granted ? "Allowed" : "Withdrawn"}</td>
                  <td>{e.created_at.replace("T", " ").slice(0, 19)} UTC</td>
                  <td>{e.policy_version}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {q.data?.history.length === 0 && <p className="mt-4 text-sm">No choices recorded yet.</p>}
        </div>
      </Panel>
      <Panel
        title="Signed-in devices & recovery"
        description="Every device needs its own authenticator check. Financial data is locked after 15 minutes of inactivity."
      >
        {sec.data ? (
          <>
            <p className="text-sm">{sec.data.recoveryCodesLeft} unused recovery codes</p>
            <Button className="mt-3" variant="outline" onClick={() => rec.mutate()}>
              Replace recovery codes
            </Button>
            {recovery.length > 0 && (
              <div className="mt-4 grid grid-cols-2 font-mono text-sm">
                {recovery.map((c) => (
                  <code key={c}>{c}</code>
                ))}
              </div>
            )}
            {sec.data.sessions.map((s) => (
              <div
                key={s.id}
                className="mt-4 grid gap-2 border-t pt-4 sm:grid-cols-[minmax(0,1fr)_auto]"
              >
                <p className="break-words text-xs">
                  {s.current ? "This device" : "Other device"} · Last seen{" "}
                  {s.lastSeenAt.slice(0, 19)} UTC
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => revoke.mutate({ data: { id: s.id } })}
                >
                  Sign out this device
                </Button>
              </div>
            ))}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Confirm your authenticator to see signed-in devices.{" "}
            <Link to="/verify" className="text-primary underline">
              Confirm code
            </Link>
          </p>
        )}
      </Panel>
      <Panel
        title="Data access history"
        description="Server-side access records show the latest 30 operations, without copying your financial details into logs."
      >
        {q.data?.access.map((a) => (
          <p key={a.id} className="border-b py-3 text-xs">
            {a.created_at.slice(0, 19)} UTC · {a.action} · {a.data_type}
          </p>
        ))}
      </Panel>
      <Panel title="Questions or a grievance?">
        <p className="mt-3 text-sm">
          Contact{" "}
          <a href="mailto:ashnabh@gmail.com" className="text-primary underline">
            ashnabh@gmail.com
          </a>
          . Read our{" "}
          <Link to="/privacy" className="text-primary underline">
            privacy policy
          </Link>{" "}
          for purposes, retention and your choices.
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          The legal business name and formal grievance response timeline still need confirmation
          before public launch.
        </p>
      </Panel>
      {(update.isError ||
        exp.isError ||
        erase.isError ||
        rec.isError ||
        revoke.isError ||
        error) && (
        <p role="alert" className="text-destructive">
          The action could not complete. Confirm your authenticator and try again. {error}
        </p>
      )}
    </div>
  );
}
