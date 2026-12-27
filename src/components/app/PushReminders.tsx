import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Panel } from "@/components/app/Workspace";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable-client";
import { disablePush, enablePush, pushConfigured, type PushResult } from "@/lib/push";
import {
  getPushDevice,
  removePushDevice,
  savePushDevice,
  sendTestPush,
} from "@/lib/push.functions";

const PROBLEMS: Record<Exclude<PushResult["status"], "registered">, string> = {
  "not-configured": "Push notifications are not set up yet.",
  unsupported:
    "This browser cannot receive notifications. On an iPhone or iPad they are not available yet.",
  "open-in-new-tab": "Open the app in its own browser tab, then turn notifications on.",
  denied: "Notifications are blocked. Allow them in your browser's site settings and try again.",
};

export function PushReminders({ consented }: { consented: boolean }) {
  const { data: session } = lovable.auth.useSession();
  const qc = useQueryClient();
  const stateFn = useServerFn(getPushDevice),
    saveFn = useServerFn(savePushDevice),
    removeFn = useServerFn(removePushDevice),
    testFn = useServerFn(sendTestPush);
  const [message, setMessage] = useState("");
  const key = ["push-device", session?.user.id];
  const device = useQuery({
    queryKey: key,
    queryFn: () => stateFn(),
    enabled: !!session && pushConfigured,
    retry: false,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: key });
  const enable = useMutation({
    mutationFn: async () => {
      const result = await enablePush();
      if (result.status !== "registered") return PROBLEMS[result.status];
      await saveFn({ data: { token: result.token } });
      return "Notifications are on for this device.";
    },
    onSuccess: async (text) => {
      setMessage(text);
      await refresh();
    },
    onError: () => setMessage("Could not turn notifications on. Please try again."),
  });
  const disable = useMutation({
    mutationFn: async () => {
      await removeFn();
      await disablePush();
    },
    onSuccess: async () => {
      setMessage("Notifications are off for this device.");
      await refresh();
    },
    onError: () => setMessage("Could not turn notifications off. Please try again."),
  });
  const test = useMutation({
    mutationFn: () => testFn(),
    onSuccess: () => setMessage("Test sent. Switch to another tab to see it arrive."),
    onError: () => setMessage("The test notification could not be sent."),
  });
  return (
    <Panel
      title="Notifications on this device"
      description="A push reminder 7 days before, 1 day before and on the due date. It names the type of bill, never the bill's name or amount. They continue after the automatic sign-out; use Sign out to stop them on this browser."
    >
      <div className="mt-4 grid gap-3 text-sm">
        {!pushConfigured ? (
          <p>Push notifications are not set up yet: Firebase still needs to be connected.</p>
        ) : !consented ? (
          <p>
            First allow notifications under{" "}
            <Link to="/profile" className="text-primary underline">
              Privacy &amp; security
            </Link>
            .
          </p>
        ) : device.data?.registered ? (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={test.isPending} onClick={() => test.mutate()}>
              Send a test
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={disable.isPending}
              onClick={() => disable.mutate()}
            >
              Turn off on this device
            </Button>
          </div>
        ) : (
          <div>
            <Button size="sm" disabled={enable.isPending} onClick={() => enable.mutate()}>
              Turn on notifications
            </Button>
          </div>
        )}
        {message && <p role="status">{message}</p>}
      </div>
    </Panel>
  );
}
