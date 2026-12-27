import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/jobs/bill-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const parsed = z
          .object({ kind: z.literal("bill-reminders") })
          .safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
        try {
          const { runBillReminders } = await import("@/lib/push-reminders.server");
          const result = await runBillReminders(new URL(request.url).origin);
          return Response.json(
            { ok: true, configured: result.configured },
            { headers: { "Cache-Control": "no-store" } },
          );
        } catch {
          console.error("Bill reminders did not finish; they will be tried again.");
          return Response.json({ error: "Reminders unavailable" }, { status: 503 });
        }
      },
    },
  },
});
