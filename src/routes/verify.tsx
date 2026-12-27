import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Workspace, Panel } from "@/components/app/Workspace";
import { metadata } from "@/components/app/page-metadata";
import { getSecurityState, startTotpSetup, submitSecondStep } from "@/lib/security.functions";
import { lovable } from "@/integrations/lovable-client";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/verify")({
  head: () =>
    metadata(
      "Protect your account",
      "Set up or confirm your authenticator to protect financial records.",
    ),
  component: Page,
});
function Page() {
  return (
    <Workspace
      title="Protect your account"
      subtitle="A second step keeps your financial details private on every device."
      publicPage
    >
      <Verify />
    </Workspace>
  );
}
function Verify() {
  const { data: session } = lovable.auth.useSession();
  const qc = useQueryClient(),
    router = useRouter();
  const [code, setCode] = useState(""),
    [codes, setCodes] = useState<string[]>([]);
  const stateFn = useServerFn(getSecurityState),
    setupFn = useServerFn(startTotpSetup),
    verifyFn = useServerFn(submitSecondStep);
  const state = useQuery({
    queryKey: ["security", session?.user.id],
    queryFn: () => stateFn(),
    enabled: !!session,
    retry: false,
  });
  const setup = useMutation({ mutationFn: () => setupFn() });
  const verify = useMutation({
    mutationFn: () => verifyFn({ data: { code } }),
    onSuccess: async (r) => {
      if (r.ok) {
        setCodes(r.recoveryCodes ?? []);
        await qc.invalidateQueries({ queryKey: ["security"] });
        if (!r.recoveryCodes) void router.navigate({ to: "/home" });
      }
    },
  });
  if (!session)
    return (
      <Panel title="Sign in first">
        <p className="mt-3 text-sm">Open the sign-in page before setting up an authenticator.</p>
        <Button asChild className="mt-4">
          <Link to="/">Go to sign in</Link>
        </Button>
      </Panel>
    );
  return (
    <Panel
      title={
        state.data?.status === "needs_setup"
          ? "Set up an authenticator"
          : "Confirm your authenticator"
      }
      description="Use an authenticator app. Your setup key stays private to you; never share it."
    >
      <div className="max-w-lg grid gap-4">
        {state.data?.status === "ok" && codes.length === 0 ? (
          <>
            <p>This device is verified.</p>
            <Button asChild>
              <Link to="/home">Open my overview</Link>
            </Button>
          </>
        ) : codes.length > 0 ? (
          <>
            <h3 className="font-semibold">Save your recovery codes</h3>
            <p className="text-sm text-muted-foreground">
              Each code works once. Keep them somewhere safe; they will not be shown again.
            </p>
            <div className="grid grid-cols-2 gap-2 font-mono text-sm">
              {codes.map((c) => (
                <code key={c} className="rounded bg-muted p-2">
                  {c}
                </code>
              ))}
            </div>
            <Button asChild>
              <Link to="/home">I saved my codes</Link>
            </Button>
          </>
        ) : (
          <>
            {state.data?.status === "needs_setup" && !setup.data && (
              <Button onClick={() => setup.mutate()} disabled={setup.isPending}>
                Start authenticator setup
              </Button>
            )}
            {setup.data && (
              <>
                <p className="text-sm">
                  In your authenticator app, add a time-based account named Personal Fin Manager and
                  enter this key.
                </p>
                <code className="break-all rounded-lg bg-muted p-4 text-sm">
                  {setup.data.secret}
                </code>
              </>
            )}
            <label className="finance-label">
              Authenticator or recovery code
              <input
                className="finance-input"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                maxLength={20}
              />
            </label>
            <Button onClick={() => verify.mutate()} disabled={verify.isPending || code.length < 6}>
              Confirm code
            </Button>
          </>
        )}
        {(state.isError || setup.isError || verify.isError) && (
          <p role="alert" className="text-destructive text-sm">
            Unable to verify this device. Please try again.
          </p>
        )}
        {verify.data && !verify.data.ok && (
          <p role="alert" className="text-destructive text-sm">
            {verify.data.reason === "locked"
              ? "Too many tries. Wait five minutes."
              : "That code is not right. Try again."}
          </p>
        )}
      </div>
    </Panel>
  );
}
